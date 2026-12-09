#include "JwtFilter.h"
#include <jwt-cpp/jwt.h>
#include <jwt-cpp/traits/nlohmann-json/traits.h> // Подключаем traits
#include <drogon/drogon.h>

void JwtFilter::doFilter(const drogon::HttpRequestPtr& req,
    drogon::FilterCallback&& fcb,
    drogon::FilterChainCallback&& fccb) {
    auto authHeader = req->getHeader("Authorization");

    if (authHeader.empty() || authHeader.find("Bearer ") != 0) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k401Unauthorized);
        resp->setBody("Missing or invalid Authorization header");
        fcb(resp);
        return;
    }

    std::string token = authHeader.substr(7);

    try {
        // Явно указываем traits
        auto decoded = jwt::decode<jwt::traits::nlohmann_json>(token);
        auto verifier = jwt::verify<jwt::traits::nlohmann_json>()
            .allow_algorithm(jwt::algorithm::hs256{ "super_secret_key" });
        verifier.verify(decoded);
        fccb();
    }
    catch (const std::exception& e) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k401Unauthorized);
        resp->setBody("Invalid token: " + std::string(e.what()));
        fcb(resp);
    }
}