#pragma once
#include <drogon/HttpController.h>

class MenuController : public drogon::HttpController<MenuController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(MenuController::getAll, "/menu", drogon::Get);
    ADD_METHOD_TO(MenuController::create, "/menu", drogon::Post, "AdminFilter");
    ADD_METHOD_TO(MenuController::update, "/menu/{id}", drogon::Put, "AdminFilter");
    ADD_METHOD_TO(MenuController::remove, "/menu/{id}", drogon::Delete, "AdminFilter");
    METHOD_LIST_END

        void getAll(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    void create(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    void update(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id);
    void remove(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id);
};