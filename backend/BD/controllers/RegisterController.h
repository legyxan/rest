#pragma once
#include <drogon/HttpController.h>

class RegisterController : public drogon::HttpController<RegisterController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(RegisterController::registerUser, "/register", drogon::Post);
    METHOD_LIST_END

        void registerUser(const drogon::HttpRequestPtr& req,
            std::function<void(const drogon::HttpResponsePtr&)>&& callback);
};