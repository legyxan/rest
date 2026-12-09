
#pragma once

#include <string>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <json/json.h>
#include <jwt-cpp/jwt.h>
#include <jwt-cpp/traits/nlohmann-json/traits.h>

struct AuthIdentity {
    std::string username;
    std::string role;
    int staffId = 0;
    bool valid = false;
};

inline AuthIdentity readIdentity(
    const drogon::HttpRequestPtr& req
) {
    AuthIdentity out;

    const auto header = req->getHeader("Authorization");

    if (header.rfind("Bearer ", 0) != 0) {
        return out;
    }

    try {
        auto decoded =
            jwt::decode<jwt::traits::nlohmann_json>(
                header.substr(7)
            );

        auto verifier =
            jwt::verify<jwt::traits::nlohmann_json>()
            .allow_algorithm(
                jwt::algorithm::hs256{ "super_secret_key" }
            );

        verifier.verify(decoded);

        out.username =
            decoded.get_payload_claim("username").as_string();

        out.role =
            decoded.get_payload_claim("role").as_string();

        // staffId остаётся равным 0.
        // В контроллерах проекта это поле не используется.

        out.valid = !out.username.empty();
    }
    catch (const std::exception&) {
        out.valid = false;
    }

    return out;
}

inline drogon::HttpResponsePtr authError(
    drogon::HttpStatusCode code,
    const std::string& message
) {
    Json::Value body;
    body["error"] = message;

    auto response =
        drogon::HttpResponse::newHttpJsonResponse(body);

    response->setStatusCode(code);

    return response;
}
