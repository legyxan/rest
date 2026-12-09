#pragma once
#include <string>
#include <json/json.h>

struct Order {
    int order_id;
    int client_id;
    double total_amount;
    std::string status;
};
