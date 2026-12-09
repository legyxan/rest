#include "ProductController.h"
#include <drogon/drogon.h>

void ProductController::getAll(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto dbClient = drogon::app().getDbClient();
    dbClient->execSqlAsync(
        "SELECT product_id, name, current_stock_kg, min_stock_kg FROM products",
        [callback](const drogon::orm::Result& result) {
            Json::Value ret(Json::arrayValue);
            for (const auto& row : result) {
                Json::Value item;
                item["product_id"] = row["product_id"].as<int>();
                item["name"] = row["name"].as<std::string>();
                item["current_stock_kg"] = row["current_stock_kg"].as<double>();
                item["min_stock_kg"] = row["min_stock_kg"].as<double>();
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

void ProductController::create(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto json = req->getJsonObject();
    if (!json) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k400BadRequest);
        callback(resp);
        return;
    }

    auto dbClient = drogon::app().getDbClient();
    // supplier_id ставим по умолчанию 1, чтобы не усложнять форму
    dbClient->execSqlAsync("INSERT INTO products (name, current_stock_kg, min_stock_kg, supplier_id) VALUES (?, ?, ?, 1)",
        [callback](const drogon::orm::Result& r) {
            Json::Value ret;
            ret["message"] = "Product created";
            callback(drogon::HttpResponse::newHttpJsonResponse(ret));
        },
        [callback](const drogon::orm::DrogonDbException& e) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k500InternalServerError);
            resp->setBody("DB Error: " + std::string(e.base().what()));
            callback(resp);
        },
        (*json)["name"].asString(), (*json)["current_stock_kg"].asDouble(), (*json)["min_stock_kg"].asDouble());
}

void ProductController::remove(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id) {
    auto dbClient = drogon::app().getDbClient();
    dbClient->execSqlAsync("DELETE FROM products WHERE product_id=?",
        [callback](const drogon::orm::Result& r) {
            Json::Value ret;
            ret["message"] = "Product deleted";
            callback(drogon::HttpResponse::newHttpJsonResponse(ret));
        },
        [callback](const drogon::orm::DrogonDbException& e) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k500InternalServerError);
            resp->setBody("DB Error: " + std::string(e.base().what()));
            callback(resp);
        },
        id);
}