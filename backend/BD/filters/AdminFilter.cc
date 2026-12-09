#include "AdminFilter.h"
#include <jwt-cpp/jwt.h>
#include <jwt-cpp/traits/nlohmann-json/traits.h>
#include <drogon/drogon.h>
#include <string>
#include <unordered_set>

void AdminFilter::doFilter(const drogon::HttpRequestPtr& req,
    drogon::FilterCallback&& fcb,
    drogon::FilterChainCallback&& fccb) {
    const auto authHeader = req->getHeader("Authorization");
    if (authHeader.rfind("Bearer ", 0) != 0) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k401Unauthorized);
        resp->setBody("Authentication required");
        fcb(resp);
        return;
    }

    try {
        const std::string token = authHeader.substr(7);
        auto decoded = jwt::decode<jwt::traits::nlohmann_json>(token);
        auto verifier = jwt::verify<jwt::traits::nlohmann_json>()
            .allow_algorithm(jwt::algorithm::hs256{"super_secret_key"});
        verifier.verify(decoded);

        if (!decoded.has_payload_claim("role")) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k403Forbidden);
            resp->setBody("Staff role required");
            fcb(resp);
            return;
        }

        const auto role = decoded.get_payload_claim("role").as_string();
        static const std::unordered_set<std::string> staffRoles{
            "admin", "manager", "waiter", "chef", "cashier"
        };
        if (staffRoles.find(role) == staffRoles.end()) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k403Forbidden);
            resp->setBody("Administrator or staff access required");
            fcb(resp);
            return;
        }
        fccb();
    }
    catch (const std::exception&) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k401Unauthorized);
        resp->setBody("Invalid or expired token");
        fcb(resp);
    }
}
