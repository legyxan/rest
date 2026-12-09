#include "SupplierController.h"
#include <drogon/drogon.h>

void SupplierController::getAll(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto dbClient = drogon::app().getDbClient();
    dbClient->execSqlAsync(
        "SELECT supplier_id, name FROM suppliers",
        [callback](const drogon::orm::Result& result) {
            Json::Value ret(Json::arrayValue);
            for (const auto& row : result) {
                Json::Value s;
                s["supplier_id"] = row["supplier_id"].as<int>();
                s["name"] = row["name"].as<std::string>();
                ret.append(s);
            }
            callback(drogon::HttpResponse::newHttpJsonResponse(ret));
        },
        [callback](const drogon::orm::DrogonDbException& e) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k500InternalServerError);
            callback(resp);
        });
}