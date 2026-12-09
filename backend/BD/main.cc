#include <drogon/drogon.h>

int main() {
    // 1. Загружаем настройки (порт 5555, доступ к БД)
    drogon::app().loadConfigFile("config.json");

    // 2. Включаем CORS с помощью встроенных "советов" (Advice) Drogon
    drogon::app()
        // Этот блок перехватывает предварительные OPTIONS-запросы от браузера
        .registerPreRoutingAdvice([](const drogon::HttpRequestPtr& req,
            drogon::FilterCallback&& stop,
            drogon::FilterChainCallback&& pass) {
                // Если это OPTIONS-запрос, мы сразу отвечаем на него
                if (req->method() == drogon::Options) {
                    auto resp = drogon::HttpResponse::newHttpResponse();
                    // Разрешаем запросы с любого источника (для разработки)
                    resp->addHeader("Access-Control-Allow-Origin", "*");
                    // Разрешаем нужные методы
                    resp->addHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                    // Разрешаем нужные заголовки (включая Authorization для JWT)
                    resp->addHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
                    stop(resp); // Останавливаем дальнейшую обработку, возвращаем ответ
                }
                else {
                    pass(); // Пропускаем запрос дальше
                }
            })
        // Этот блок добавляет заголовок CORS ко всем остальным ответам
        .registerPostHandlingAdvice([](const drogon::HttpRequestPtr& req,
            const drogon::HttpResponsePtr& resp) {
                resp->addHeader("Access-Control-Allow-Origin", "*");
            });

    LOG_INFO << "Server started on port 5555. CORS enabled.";

    // 3. Запускаем сервер
    drogon::app().run();
    return 0;
}