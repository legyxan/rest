#include "AuthController.h"
#include <jwt-cpp/jwt.h>
#include <jwt-cpp/traits/nlohmann-json/traits.h>
#include <drogon/drogon.h>

void AuthController::login(const drogon::HttpRequestPtr& req,
    std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto json = req->getJsonObject();
    if (!json) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k400BadRequest);
        resp->setBody("Bad Request");
        callback(resp);
        return;
    }

    std::string username = (*json)["username"].asString();
    std::string password = (*json)["password"].asString();

    auto dbClient = drogon::app().getDbClient();

    // ВНИМАНИЕ: Используем '?' вместо '$1' и '$2'
    dbClient->execSqlAsync(
        "SELECT staff_id, full_name, role FROM staff WHERE login = ? AND password = ?",
        [callback, username](const drogon::orm::Result& result) {
            if (result.empty()) {
                auto resp = drogon::HttpResponse::newHttpResponse();
                resp->setStatusCode(drogon::k401Unauthorized);
                resp->setBody("Invalid credentials");
                callback(resp);
                return;
            }

            const auto& row = result[0];
            std::string role = row["role"].as<std::string>();

            auto token = jwt::create<jwt::traits::nlohmann_json>()
                .set_issuer("restaurant_api")
                .set_type("JWS")
                .set_payload_claim("username", username)
                .set_payload_claim("staff_id", row["staff_id"].as<int>())
                .set_payload_claim("full_name", row["full_name"].as<std::string>())
                .set_payload_claim("role", role)
                .set_expires_at(std::chrono::system_clock::now() + std::chrono::hours{ 24 })
                .sign(jwt::algorithm::hs256{ "super_secret_key" });

            Json::Value ret;
            ret["token"] = token;
            callback(drogon::HttpResponse::newHttpJsonResponse(ret));
        },
        [callback](const drogon::orm::DrogonDbException& e) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k500InternalServerError);
            resp->setBody("DB Error: " + std::string(e.base().what()));
            callback(resp);
        },
        username, password
    );
}