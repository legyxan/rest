#pragma execution_character_set("utf-8")
#include "BookingController.h"
#include "../AuthUtils.h"
#include <drogon/drogon.h>
#include <algorithm>
#include <cctype>

namespace { bool isCustomerRole(std::string role) { std::transform(role.begin(), role.end(), role.begin(), [](unsigned char c){ return static_cast<char>(std::tolower(c)); }); return role == "user" || role == "client" || role == "customer"; } }

using namespace drogon;

void BookingController::getAll(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& callback) {
    const auto who = readIdentity(req);
    if (!who.valid) { callback(authError(k401Unauthorized, "Требуется вход")); return; }
    auto db = app().getDbClient();
    const std::string sql = isCustomerRole(who.role)
      ? "SELECT b.booking_id,b.booking_date,b.guest_count,COALESCE(b.status,'active') AS status,b.client_id,t.table_number,c.full_name FROM bookings b LEFT JOIN restaurant_tables t ON t.table_id=b.table_id LEFT JOIN clients c ON c.client_id=b.client_id JOIN staff s ON s.staff_id=c.account_staff_id WHERE s.login=? ORDER BY b.booking_date DESC"
      : "SELECT b.booking_id,b.booking_date,b.guest_count,COALESCE(b.status,'active') AS status,b.client_id,t.table_number,c.full_name FROM bookings b LEFT JOIN restaurant_tables t ON t.table_id=b.table_id LEFT JOIN clients c ON c.client_id=b.client_id ORDER BY b.booking_date DESC";
    auto ok = [callback](const orm::Result& rows) {
        Json::Value out(Json::arrayValue);
        for (const auto& r : rows) {
            Json::Value b; b["booking_id"] = r["booking_id"].as<int>();
            b["booking_date"] = r["booking_date"].as<std::string>(); b["guest_count"] = r["guest_count"].as<int>();
            b["status"] = r["status"].as<std::string>(); b["table_number"] = r["table_number"].isNull() ? 0 : r["table_number"].as<int>();
            b["client_name"] = r["full_name"].isNull() ? "Удалённый клиент" : r["full_name"].as<std::string>(); out.append(b);
        }
        callback(HttpResponse::newHttpJsonResponse(out));
    };
    auto fail = [callback](const orm::DrogonDbException& e) { LOG_ERROR << "GET /bookings: " << e.base().what(); callback(authError(k500InternalServerError, "Не удалось загрузить бронирования")); };
    if (isCustomerRole(who.role)) db->execSqlAsync(sql, ok, fail, who.username); else db->execSqlAsync(sql, ok, fail);
}

void BookingController::getTables(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& callback) {
    if (!readIdentity(req).valid) { callback(authError(k401Unauthorized, "Требуется вход")); return; }
    app().getDbClient()->execSqlAsync("SELECT table_id,table_number,capacity,status FROM restaurant_tables ORDER BY table_number",
      [callback](const orm::Result& rows) { Json::Value out(Json::arrayValue); for (const auto& r : rows) { Json::Value t; t["table_id"]=r["table_id"].as<int>(); t["table_number"]=r["table_number"].as<int>(); t["capacity"]=r["capacity"].as<int>(); t["status"]=r["status"].as<std::string>(); out.append(t); } callback(HttpResponse::newHttpJsonResponse(out)); },
      [callback](const orm::DrogonDbException& e) { LOG_ERROR << e.base().what(); callback(authError(k500InternalServerError,"Не удалось загрузить столики")); });
}

void BookingController::create(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& callback) {
    const auto who = readIdentity(req);
    if (!who.valid || !isCustomerRole(who.role)) { callback(authError(k403Forbidden, "Бронировать столик можно из клиентского аккаунта")); return; }
    auto j = req->getJsonObject();
    if (!j) { callback(authError(k400BadRequest,"Некорректные данные")); return; }
    const int tableId = (*j)["table_id"].asInt(); const int guests = (*j)["guest_count"].asInt();
    const std::string date = (*j)["booking_date"].asString();
    if (tableId <= 0 || guests < 1 || guests > 20 || date.size() < 16) { callback(authError(k400BadRequest,"Проверьте дату, столик и количество гостей")); return; }
    auto db = app().getDbClient();
    try {
        auto client = db->execSqlSync("SELECT c.client_id FROM clients c JOIN staff s ON s.staff_id=c.account_staff_id WHERE s.login=? LIMIT 1", who.username);
        if (client.empty()) { callback(authError(k404NotFound,"Профиль клиента не найден")); return; }
        auto table = db->execSqlSync("SELECT capacity FROM restaurant_tables WHERE table_id=?", tableId);
        if (table.empty()) { callback(authError(k404NotFound,"Столик не найден")); return; }
        if (table[0]["capacity"].as<int>() < guests) { callback(authError(k400BadRequest,"За этим столиком недостаточно мест")); return; }
        auto conflict = db->execSqlSync("SELECT booking_id FROM bookings WHERE table_id=? AND status IN ('active','Активна') AND booking_date BETWEEN DATE_SUB(?, INTERVAL 2 HOUR) AND DATE_ADD(?, INTERVAL 2 HOUR) LIMIT 1", tableId, date, date);
        if (!conflict.empty()) { callback(authError(k409Conflict,"Этот столик уже забронирован на близкое время. Выберите другой столик или время.")); return; }
        db->execSqlSync("INSERT INTO bookings(client_id,table_id,booking_date,guest_count,status) VALUES(?,?,? ,?,'active')", client[0]["client_id"].as<int>(), tableId, date, guests);
        Json::Value out; out["message"]="Столик успешно забронирован"; callback(HttpResponse::newHttpJsonResponse(out));
    } catch (const orm::DrogonDbException& e) { LOG_ERROR << "POST /bookings: " << e.base().what(); callback(authError(k500InternalServerError,"Не удалось создать бронирование. Проверьте миграцию базы данных.")); }
}
