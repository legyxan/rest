#include "DeliveryController.h"
#include <drogon/drogon.h>

void DeliveryController::getAll(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto dbClient = drogon::app().getDbClient();
    dbClient->execSqlAsync(
        "SELECT delivery_id, delivery_date, quantity_kg, status FROM deliveries",
        [callback](const drogon::orm::Result& result) {
            Json::Value ret(Json::arrayValue);
            for (const auto& row : result) {
                Json::Value item;
                item["delivery_id"] = row["delivery_id"].as<int>();
                item["delivery_date"] = row["delivery_date"].as<std::string>();
                item["quantity_kg"] = row["quantity_kg"].as<double>();
                item["status"] = row["status"].as<std::string>();
                ret.append(item);
            }
            callback(drogon::HttpResponse::newHttpJsonResponse(ret));
        },
        [callback](const drogon::orm::DrogonDbException& e) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k500InternalServerError);
            resp->setBody("DB Error");
            callback(resp);
        });
}