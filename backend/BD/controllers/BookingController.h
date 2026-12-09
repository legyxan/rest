#pragma once
#include <drogon/HttpController.h>
class BookingController : public drogon::HttpController<BookingController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(BookingController::getAll, "/bookings", drogon::Get, "JwtFilter");
        ADD_METHOD_TO(BookingController::create, "/bookings", drogon::Post, "JwtFilter");
        ADD_METHOD_TO(BookingController::getTables, "/tables", drogon::Get, "JwtFilter");
    METHOD_LIST_END
    void getAll(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&);
    void create(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&);
    void getTables(const drogon::HttpRequestPtr&, std::function<void(const drogon::HttpResponsePtr&)>&&);
};
