#pragma execution_character_set("utf-8")
#include "ClientController.h"
#include "../AuthUtils.h"
#include <drogon/drogon.h>
using namespace drogon;

void ClientController::getAll(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& callback) {
    const auto who = readIdentity(req);
    if (!who.valid || who.role == "user") { callback(authError(k403Forbidden,"Недостаточно прав")); return; }
    app().getDbClient()->execSqlAsync("SELECT client_id,full_name,phone,email,loyalty_points FROM clients ORDER BY client_id DESC",
      [callback](const orm::Result& rows) { Json::Value out(Json::arrayValue); for (const auto& r : rows) { Json::Value c; c["client_id"]=r["client_id"].as<int>(); c["full_name"]=r["full_name"].as<std::string>(); c["phone"]=r["phone"].isNull()?"":r["phone"].as<std::string>(); c["email"]=r["email"].isNull()?"":r["email"].as<std::string>(); c["loyalty_points"]=r["loyalty_points"].as<int>(); out.append(c); } callback(HttpResponse::newHttpJsonResponse(out)); },
      [callback](const orm::DrogonDbException& e) { LOG_ERROR << "GET /clients: " << e.base().what(); callback(authError(k500InternalServerError,"Не удалось загрузить клиентов")); });
}

void ClientController::remove(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& callback, int id) {
    const auto who = readIdentity(req);
    if (!who.valid || who.role != "admin") { callback(authError(k403Forbidden,"Удалять клиентов может только администратор")); return; }
    auto db = app().getDbClient();
    try {
        auto found = db->execSqlSync("SELECT account_staff_id FROM clients WHERE client_id=?", id);
        if (found.empty()) { callback(authError(k404NotFound,"Клиент не найден")); return; }
        const bool hasAccount = !found[0]["account_staff_id"].isNull();
        const int staffId = hasAccount ? found[0]["account_staff_id"].as<int>() : 0;
        db->execSqlSync("START TRANSACTION");
        db->execSqlSync("UPDATE orders SET client_id=NULL WHERE client_id=?", id);
        db->execSqlSync("UPDATE bookings SET client_id=NULL WHERE client_id=?", id);
        db->execSqlSync("DELETE FROM clients WHERE client_id=?", id);
        if (hasAccount) db->execSqlSync("DELETE FROM staff WHERE staff_id=? AND role='user'", staffId);
        db->execSqlSync("COMMIT");
        Json::Value out; out["message"]="Клиент удалён. История заказов и бронирований сохранена без персональных данных."; callback(HttpResponse::newHttpJsonResponse(out));
    } catch (const std::exception& e) { try { db->execSqlSync("ROLLBACK"); } catch (...) {} LOG_ERROR << "DELETE /clients: " << e.what(); callback(authError(k500InternalServerError,"Не удалось удалить клиента")); }
}
