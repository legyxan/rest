#pragma once
#include <drogon/HttpController.h>

class DeliveryController : public drogon::HttpController<DeliveryController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(DeliveryController::getAll, "/deliveries", drogon::Get, "AdminFilter");
    METHOD_LIST_END

        void getAll(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback);
};