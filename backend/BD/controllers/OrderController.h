#pragma once
#include <drogon/HttpController.h>
class OrderController : public drogon::HttpController<OrderController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(OrderController::getAll, "/orders", drogon::Get, "JwtFilter");
        ADD_METHOD_TO(OrderController::getOne, "/orders/{id}", drogon::Get, "JwtFilter");
        ADD_METHOD_TO(OrderController::create, "/orders", drogon::Post, "JwtFilter");
        ADD_METHOD_TO(OrderController::updateStatus, "/orders/{id}/status", drogon::Put, "JwtFilter");
        ADD_METHOD_TO(OrderController::remove, "/orders/{id}", drogon::Delete, "JwtFilter");
    METHOD_LIST_END
    void getAll(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&);
    void getOne(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&, int id);
    void create(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&);
    void updateStatus(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&, int id);
    void remove(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&, int id);
};
