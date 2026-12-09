#pragma once
#include <drogon/HttpController.h>

class SupplierController : public drogon::HttpController<SupplierController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(SupplierController::getAll, "/suppliers", drogon::Get, "AdminFilter");
    METHOD_LIST_END
        void getAll(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback);
};