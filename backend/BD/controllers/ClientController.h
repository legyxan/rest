#pragma once
#include <drogon/HttpController.h>
class ClientController : public drogon::HttpController<ClientController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(ClientController::getAll, "/clients", drogon::Get, "JwtFilter");
        ADD_METHOD_TO(ClientController::remove, "/clients/{id}", drogon::Delete, "JwtFilter");
    METHOD_LIST_END
    void getAll(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&);
    void remove(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&, int id);
};
