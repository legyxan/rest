#pragma execution_character_set("utf-8")
#include "RegisterController.h"
#include <drogon/drogon.h>

void RegisterController::registerUser(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto json = req->getJsonObject();
    if (!json) { Json::Value v; v["error"] = "Некорректный запрос"; auto r = drogon::HttpResponse::newHttpJsonResponse(v); r->setStatusCode(drogon::k400BadRequest); callback(r); return; }
    const std::string name = (*json)["full_name"].asString();
    const std::string username = (*json)["username"].asString();
    const std::string password = (*json)["password"].asString();
    const std::string phone = (*json)["phone"].asString();
    const std::string email = (*json)["email"].asString();
    auto fail = [callback](drogon::HttpStatusCode code, const std::string& message) { Json::Value v; v["error"] = message; auto r = drogon::HttpResponse::newHttpJsonResponse(v); r->setStatusCode(code); callback(r); };
    if (name.empty() || username.empty() || password.size() < 6 || phone.empty() || email.empty()) { fail(drogon::k400BadRequest, "Заполните все поля. Пароль должен содержать минимум 6 символов."); return; }
    if (email.find('@') == std::string::npos || phone.size() < 6) { fail(drogon::k400BadRequest, "Проверьте правильность телефона и электронной почты."); return; }
    auto db = drogon::app().getDbClient();
    try {
        auto exists = db->execSqlSync("SELECT staff_id FROM staff WHERE login=?", username);
        if (!exists.empty()) { fail(drogon::k409Conflict, "Этот логин уже занят"); return; }
        auto emailExists = db->execSqlSync("SELECT client_id FROM clients WHERE email=?", email);
        if (!emailExists.empty()) { fail(drogon::k409Conflict, "Аккаунт с такой почтой уже существует"); return; }
        auto inserted = db->execSqlSync("INSERT INTO staff(full_name,role,login,password) VALUES(?,'user',?,?)", name, username, password);
        int staffId = static_cast<int>(inserted.insertId());
        db->execSqlSync("INSERT INTO clients(full_name,phone,email,account_staff_id) VALUES(?,?,?,?)", name, phone, email, staffId);
        Json::Value out; out["message"] = "Регистрация успешно завершена"; callback(drogon::HttpResponse::newHttpJsonResponse(out));
    } catch (const drogon::orm::DrogonDbException& e) {
        LOG_ERROR << "Registration failed: " << e.base().what();
        fail(drogon::k500InternalServerError, "Не удалось зарегистрировать аккаунт. Проверьте обновление базы данных.");
    }
}
