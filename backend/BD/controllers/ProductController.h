#pragma once
#include <drogon/HttpController.h>

class ProductController : public drogon::HttpController<ProductController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(ProductController::getAll, "/products", drogon::Get, "AdminFilter");
    ADD_METHOD_TO(ProductController::create, "/products", drogon::Post, "AdminFilter");
    ADD_METHOD_TO(ProductController::remove, "/products/{id}", drogon::Delete, "AdminFilter");
    METHOD_LIST_END

        // Объявляем ВСЕ три метода:
        void getAll(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    void create(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    void remove(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id);
};