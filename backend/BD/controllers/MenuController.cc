#include "MenuController.h"
#include <drogon/drogon.h>

void MenuController::getAll(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto dbClient = drogon::app().getDbClient();
    LOG_INFO << "GET /menu";
    dbClient->execSqlAsync("SELECT * FROM menu_items ORDER BY item_id",
        [callback](const drogon::orm::Result& result) {
            Json::Value ret(Json::arrayValue);
            for (const auto& row : result) {
                Json::Value item;
                item["item_id"] = row["item_id"].as<int>();
                item["name"] = row["name"].as<std::string>();
                item["price"] = row["price"].as<double>();
                item["image_url"] = row["image_url"].isNull() ? "" : row["image_url"].as<std::string>();
                item["description"] = row["description"].isNull() ? "" : row["description"].as<std::string>();
                ret.append(item);
            }
            callback(drogon::HttpResponse::newHttpJsonResponse(ret));
        },
        [callback](const drogon::orm::DrogonDbException& e) {
            LOG_ERROR << "Ошибка в GET /menu: " << e.base().what();
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k500InternalServerError);
            resp->setBody("DB Error: " + std::string(e.base().what()));
            callback(resp);
        });
}

void MenuController::create(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto json = req->getJsonObject();
    if (!json) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k400BadRequest);
        resp->setBody("Missing JSON");
        callback(resp);
        return;
    }

    auto dbClient = drogon::app().getDbClient();

    // ЗАМЕНЕНО $1, $2, $3, $4 на ?
    dbClient->execSqlAsync("INSERT INTO menu_items (name, price, image_url, description, category_id) VALUES (?, ?, ?, ?, 1)",
        [callback](const drogon::orm::Result& result) {
            Json::Value ret;
            ret["message"] = "Created";
            callback(drogon::HttpResponse::newHttpJsonResponse(ret));
        },
        [callback](const drogon::orm::DrogonDbException& e) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k500InternalServerError);
            resp->setBody("DB Error: " + std::string(e.base().what()));
            callback(resp);
        },
        (*json)["name"].asString(), (*json)["price"].asDouble(), (*json)["image_url"].asString(), (*json)["description"].asString()
    );
}

void MenuController::update(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id) {
    auto json = req->getJsonObject();
    if (!json) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k400BadRequest);
        callback(resp);
        return;
    }

    auto dbClient = drogon::app().getDbClient();

    // ЗАМЕНЕНО $1, $2, $3 на ?
    dbClient->execSqlAsync("UPDATE menu_items SET name=?, price=? WHERE item_id=?",
        [callback](const drogon::orm::Result& result) {
            Json::Value ret;
            ret["message"] = "Updated";
            callback(drogon::HttpResponse::newHttpJsonResponse(ret));
        },
        [callback](const drogon::orm::DrogonDbException& e) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k500InternalServerError);
            resp->setBody("DB Error");
            callback(resp);
        },
        (*json)["name"].asString(), (*json)["price"].asDouble(), id
    );
}

void MenuController::remove(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id) {
    auto dbClient = drogon::app().getDbClient();
    try {
        // Сначала чистим связанные таблицы, иначе FK не даст удалить
        dbClient->execSqlSync("DELETE FROM dish_ingredients WHERE item_id = ?", id);
        dbClient->execSqlSync("DELETE FROM order_items WHERE item_id = ?", id);
        dbClient->execSqlSync("DELETE FROM menu_items WHERE item_id = ?", id);

        Json::Value ret;
        ret["message"] = "Deleted";
        callback(drogon::HttpResponse::newHttpJsonResponse(ret));
    }
    catch (const drogon::orm::DrogonDbException& e) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k500InternalServerError);
        resp->setBody("DB Error: " + std::string(e.base().what()));
        callback(resp);
    }
}