#pragma once
#include <drogon/HttpController.h>

class AuthController : public drogon::HttpController<AuthController> {
public:
    METHOD_LIST_BEGIN
        // Обрабатываем POST-запросы по адресу /login
        ADD_METHOD_TO(AuthController::login, "/login", drogon::Post);
    METHOD_LIST_END

        void login(const drogon::HttpRequestPtr& req,
            std::function<void(const drogon::HttpResponsePtr&)>&& callback);
};