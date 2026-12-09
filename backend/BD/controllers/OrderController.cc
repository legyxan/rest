
#pragma execution_character_set("utf-8")

#include "OrderController.h"
#include "../AuthUtils.h"
#include <drogon/drogon.h>
#include <set>
#include <stdexcept>

using namespace drogon;

void OrderController::getAll(
    const HttpRequestPtr& req,
    std::function<void(const HttpResponsePtr&)>&& callback
) {
    const auto identity = readIdentity(req);

    if (!identity.valid) {
        callback(authError(k401Unauthorized, "Требуется вход в аккаунт"));
        return;
    }

    auto db = app().getDbClient();

    const std::string sql = identity.role == "user"
        ? "SELECT o.order_id,o.client_id,o.total_amount,"
        "COALESCE(o.status,'new') AS status,"
        "COALESCE(("
        "SELECT GROUP_CONCAT(CONCAT(m.name,' (',oi.quantity,')') SEPARATOR ', ') "
        "FROM order_items oi "
        "JOIN menu_items m ON m.item_id=oi.item_id "
        "WHERE oi.order_id=o.order_id"
        "),'Нет данных') AS items_list "
        "FROM orders o "
        "JOIN clients c ON c.client_id=o.client_id "
        "JOIN staff s ON s.staff_id=c.account_staff_id "
        "WHERE s.login=? "
        "ORDER BY o.order_date DESC"

        : "SELECT o.order_id,o.client_id,o.total_amount,"
        "COALESCE(o.status,'new') AS status,"
        "COALESCE(("
        "SELECT GROUP_CONCAT(CONCAT(m.name,' (',oi.quantity,')') SEPARATOR ', ') "
        "FROM order_items oi "
        "JOIN menu_items m ON m.item_id=oi.item_id "
        "WHERE oi.order_id=o.order_id"
        "),'Нет данных') AS items_list "
        "FROM orders o "
        "ORDER BY o.order_date DESC";

    auto success = [callback](const orm::Result& rows) {
        Json::Value result(Json::arrayValue);

        for (const auto& row : rows) {
            Json::Value item;

            item["order_id"] = row["order_id"].as<int>();

            item["client_id"] = row["client_id"].isNull()
                ? 0
                : row["client_id"].as<int>();

            item["total_amount"] = row["total_amount"].as<double>();
            item["status"] = row["status"].as<std::string>();
            item["items_list"] = row["items_list"].as<std::string>();

            result.append(item);
        }

        callback(HttpResponse::newHttpJsonResponse(result));
        };

    auto failure = [callback](const orm::DrogonDbException& e) {
        LOG_ERROR << "GET /orders failed: " << e.base().what();

        Json::Value body;
        body["error"] = "Не удалось прочитать заказы из базы данных";
        body["details"] = e.base().what();

        auto response = HttpResponse::newHttpJsonResponse(body);
        response->setStatusCode(k500InternalServerError);

        callback(response);
        };

    if (identity.role == "user") {
        db->execSqlAsync(sql, success, failure, identity.username);
    }
    else {
        db->execSqlAsync(sql, success, failure);
    }
}


void OrderController::getOne(
    const HttpRequestPtr& req,
    std::function<void(const HttpResponsePtr&)>&& callback,
    int id
) {
    const auto identity = readIdentity(req);

    if (!identity.valid) {
        callback(authError(k401Unauthorized, "Требуется вход"));
        return;
    }

    auto db = app().getDbClient();

    const std::string sql = identity.role == "user"
        ? "SELECT o.order_id,o.client_id,o.total_amount,"
        "COALESCE(o.status,'new') AS status "
        "FROM orders o "
        "JOIN clients c ON c.client_id=o.client_id "
        "JOIN staff s ON s.staff_id=c.account_staff_id "
        "WHERE o.order_id=? AND s.login=?"

        : "SELECT order_id,client_id,total_amount,"
        "COALESCE(status,'new') AS status "
        "FROM orders WHERE order_id=?";

    auto success = [callback](const orm::Result& rows) {
        if (rows.empty()) {
            callback(authError(k404NotFound, "Заказ не найден"));
            return;
        }

        const auto& r = rows[0];

        Json::Value v;

        v["order_id"] = r["order_id"].as<int>();

        v["client_id"] = r["client_id"].isNull()
            ? 0
            : r["client_id"].as<int>();

        v["total_amount"] = r["total_amount"].as<double>();
        v["status"] = r["status"].as<std::string>();

        callback(HttpResponse::newHttpJsonResponse(v));
        };

    auto fail = [callback](const orm::DrogonDbException& e) {
        LOG_ERROR << e.base().what();

        callback(authError(
            k500InternalServerError,
            "Ошибка чтения заказа"
        ));
        };

    if (identity.role == "user") {
        db->execSqlAsync(sql, success, fail, id, identity.username);
    }
    else {
        db->execSqlAsync(sql, success, fail, id);
    }
}


void OrderController::create(
    const HttpRequestPtr& req,
    std::function<void(const HttpResponsePtr&)>&& callback
) {
    const auto identity = readIdentity(req);

    if (!identity.valid || identity.role != "user") {
        callback(authError(
            k403Forbidden,
            "Заказ доступен только клиентскому аккаунту"
        ));
        return;
    }

    auto json = req->getJsonObject();

    if (!json ||
        !(*json)["items"].isArray() ||
        (*json)["items"].empty()) {

        callback(authError(k400BadRequest, "Корзина пуста"));
        return;
    }

    auto db = app().getDbClient();

    try {
        auto client = db->execSqlSync(
            "SELECT c.client_id "
            "FROM clients c "
            "JOIN staff s ON s.staff_id=c.account_staff_id "
            "WHERE s.login=? LIMIT 1",
            identity.username
        );

        if (client.empty()) {
            callback(authError(
                k404NotFound,
                "Профиль клиента не найден. Войдите заново или обратитесь к администратору."
            ));
            return;
        }

        int clientId = client[0]["client_id"].as<int>();

        auto order = db->execSqlSync(
            "INSERT INTO orders(client_id,staff_id,table_id,total_amount,status) "
            "VALUES(?,NULL,NULL,0,'new')",
            clientId
        );

        int orderId = static_cast<int>(order.insertId());

        double total = 0;

        for (const auto& it : (*json)["items"]) {
            int itemId = it["item_id"].asInt();
            int qty = it["quantity"].asInt();

            if (qty < 1 || qty > 50) {
                throw std::runtime_error(
                    "Недопустимое количество блюда"
                );
            }

            auto dish = db->execSqlSync(
                "SELECT price FROM menu_items "
                "WHERE item_id=? AND is_available=1",
                itemId
            );

            if (dish.empty()) {
                throw std::runtime_error(
                    "Одно из блюд больше недоступно"
                );
            }

            double price = dish[0]["price"].as<double>();

            total += price * qty;

            db->execSqlSync(
                "INSERT INTO order_items(order_id,item_id,quantity,price_at_sale) "
                "VALUES(?,?,?,?)",
                orderId,
                itemId,
                qty,
                price
            );
        }

        db->execSqlSync(
            "UPDATE orders SET total_amount=? WHERE order_id=?",
            total,
            orderId
        );

        Json::Value out;
        out["message"] = "Заказ успешно оформлен";
        out["order_id"] = orderId;

        callback(HttpResponse::newHttpJsonResponse(out));

    }
    catch (const std::exception& e) {
        LOG_ERROR << "POST /orders failed: " << e.what();

        Json::Value body;
        body["error"] = "Не удалось оформить заказ";
        body["details"] = e.what();

        auto response = HttpResponse::newHttpJsonResponse(body);
        response->setStatusCode(k500InternalServerError);

        callback(response);
    }
}


void OrderController::updateStatus(
    const HttpRequestPtr& req,
    std::function<void(const HttpResponsePtr&)>&& callback,
    int id
) {
    const auto identity = readIdentity(req);

    if (!identity.valid || identity.role == "user") {
        callback(authError(k403Forbidden, "Недостаточно прав"));
        return;
    }

    auto json = req->getJsonObject();

    if (!json || !(*json)["status"].isString()) {
        callback(authError(k400BadRequest, "Не указан статус"));
        return;
    }

    std::string status = (*json)["status"].asString();

    static const std::set<std::string> allowed{
        "new",
        "in_progress",
        "paid",
        "cancelled"
    };

    if (!allowed.count(status)) {
        callback(authError(k400BadRequest, "Недопустимый статус"));
        return;
    }

    app().getDbClient()->execSqlAsync(
        "UPDATE orders SET status=? WHERE order_id=?",

        [callback](const orm::Result&) {
            Json::Value v;
            v["message"] = "Статус обновлён";

            callback(HttpResponse::newHttpJsonResponse(v));
        },

        [callback](const orm::DrogonDbException& e) {
            LOG_ERROR << e.base().what();

            callback(authError(
                k500InternalServerError,
                "Не удалось обновить статус"
            ));
        },

        status,
        id
    );
}


void OrderController::remove(
    const HttpRequestPtr& req,
    std::function<void(const HttpResponsePtr&)>&& callback,
    int id
) {
    const auto identity = readIdentity(req);

    if (!identity.valid || identity.role == "user") {
        callback(authError(k403Forbidden, "Недостаточно прав"));
        return;
    }

    auto db = app().getDbClient();

    try {
        db->execSqlSync(
            "DELETE FROM order_items WHERE order_id=?",
            id
        );

        db->execSqlSync(
            "DELETE FROM orders WHERE order_id=?",
            id
        );

        Json::Value v;
        v["message"] = "Заказ удалён";

        callback(HttpResponse::newHttpJsonResponse(v));

    }
    catch (const std::exception& e) {
        LOG_ERROR << e.what();

        callback(authError(
            k500InternalServerError,
            "Не удалось удалить заказ"
        ));
    }
}
