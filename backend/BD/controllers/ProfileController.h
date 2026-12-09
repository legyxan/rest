#pragma once
#include <drogon/HttpController.h>

class ProfileController : public drogon::HttpController<ProfileController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(ProfileController::get, "/profile", drogon::Get, "JwtFilter");
        ADD_METHOD_TO(ProfileController::update, "/profile", drogon::Put, "JwtFilter");
    METHOD_LIST_END

    void get(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&);
    void update(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&);
};
