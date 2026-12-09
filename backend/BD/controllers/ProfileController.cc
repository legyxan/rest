#pragma execution_character_set("utf-8")
#include "ProfileController.h"
#include "../AuthUtils.h"
#include <drogon/drogon.h>
#include <algorithm>
#include <cctype>

using namespace drogon;

namespace {
bool isCustomer(const std::string& role) {
    std::string value = role;
    std::transform(value.begin(), value.end(), value.begin(),
        [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
    return value == "user" || value == "client" || value == "customer";
}
HttpResponsePtr profileError(HttpStatusCode code, const std::string& message) {
    return authError(code, message);
}
}

void ProfileController::get(const HttpRequestPtr& req,
    std::function<void(const HttpResponsePtr&)>&& callback) {
    const auto who = readIdentity(req);
    if (!who.valid || !isCustomer(who.role)) {
        callback(profileError(k403Forbidden, "Личный кабинет доступен клиентскому аккаунту"));
        return;
    }
    app().getDbClient()->execSqlAsync(
        "SELECT s.full_name,s.login,c.phone,c.email FROM staff s "
        "LEFT JOIN clients c ON c.account_staff_id=s.staff_id WHERE s.login=? LIMIT 1",
        [callback](const orm::Result& rows) {
            if (rows.empty()) { callback(profileError(k404NotFound, "Профиль не найден")); return; }
            Json::Value out;
            out["full_name"] = rows[0]["full_name"].as<std::string>();
            out["username"] = rows[0]["login"].as<std::string>();
            out["phone"] = rows[0]["phone"].isNull() ? "" : rows[0]["phone"].as<std::string>();
            out["email"] = rows[0]["email"].isNull() ? "" : rows[0]["email"].as<std::string>();
            callback(HttpResponse::newHttpJsonResponse(out));
        },
        [callback](const orm::DrogonDbException& e) {
            LOG_ERROR << "GET /profile: " << e.base().what();
            callback(profileError(k500InternalServerError, "Не удалось загрузить профиль"));
        }, who.username);
}

void ProfileController::update(const HttpRequestPtr& req,
    std::function<void(const HttpResponsePtr&)>&& callback) {
    const auto who = readIdentity(req);
    if (!who.valid || !isCustomer(who.role)) {
        callback(profileError(k403Forbidden, "Изменять профиль можно только из клиентского аккаунта"));
        return;
    }
    auto j = req->getJsonObject();
    if (!j) { callback(profileError(k400BadRequest, "Некорректные данные")); return; }

    const std::string name = (*j).get("full_name", "").asString();
    const std::string login = (*j).get("username", "").asString();
    const std::string phone = (*j).get("phone", "").asString();
    const std::string email = (*j).get("email", "").asString();
    const std::string currentPassword = (*j).get("current_password", "").asString();
    const std::string newPassword = (*j).get("new_password", "").asString();

    if (name.empty() || login.empty() || login.size() > 50 || name.size() > 255 ||
        phone.size() > 20 || email.size() > 100 ||
        (!email.empty() && email.find('@') == std::string::npos)) {
        callback(profileError(k400BadRequest, "Проверьте ФИО, логин, телефон и почту"));
        return;
    }
    if (!newPassword.empty() && (currentPassword.empty() || newPassword.size() < 6)) {
        callback(profileError(k400BadRequest, "Для смены пароля укажите текущий пароль; новый пароль — не короче 6 символов"));
        return;
    }

    auto db = app().getDbClient();
    try {
        auto account = db->execSqlSync(
            "SELECT staff_id,password FROM staff WHERE login=? AND role IN ('user','client','customer') LIMIT 1",
            who.username);
        if (account.empty()) { callback(profileError(k404NotFound, "Аккаунт не найден")); return; }
        const int staffId = account[0]["staff_id"].as<int>();
        if (!newPassword.empty() && account[0]["password"].as<std::string>() != currentPassword) {
            callback(profileError(k400BadRequest, "Текущий пароль указан неверно")); return;
        }
        auto loginTaken = db->execSqlSync("SELECT staff_id FROM staff WHERE login=? AND staff_id<>? LIMIT 1", login, staffId);
        if (!loginTaken.empty()) { callback(profileError(k409Conflict, "Этот логин уже занят")); return; }
        if (!email.empty()) {
            auto emailTaken = db->execSqlSync("SELECT client_id FROM clients WHERE email=? AND (account_staff_id IS NULL OR account_staff_id<>?) LIMIT 1", email, staffId);
            if (!emailTaken.empty()) { callback(profileError(k409Conflict, "Эта почта уже используется")); return; }
        }
        db->execSqlSync("UPDATE staff SET full_name=?,login=?,password=IF(?='',password,?) WHERE staff_id=?",
            name, login, newPassword, newPassword, staffId);
        db->execSqlSync(
            "INSERT INTO clients(full_name,phone,email,account_staff_id) VALUES(?,?,?,?) "
            "ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),phone=VALUES(phone),email=VALUES(email)",
            name, phone, email, staffId);

        Json::Value out;
        out["message"] = "Данные профиля сохранены";
        out["username_changed"] = (login != who.username);
        out["username"] = login;
        callback(HttpResponse::newHttpJsonResponse(out));
    } catch (const orm::DrogonDbException& e) {
        LOG_ERROR << "PUT /profile: " << e.base().what();
        callback(profileError(k500InternalServerError, "Не удалось сохранить профиль. Проверьте структуру базы данных"));
    }
}
