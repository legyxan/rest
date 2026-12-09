#pragma once
#include <string>
#include <json/json.h>

struct Client {
    int client_id;
    std::string full_name;
    std::string phone;
    std::string email;
    int loyalty_points;
};
