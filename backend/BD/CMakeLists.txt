cmake_minimum_required(VERSION 3.20)
project(MyBackend VERSION 1.0.0 LANGUAGES CXX)

# Устанавливаем стандарт C++17
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
# --- ИСПРАВЛЕНИЕ ОШИБОК КОНФИГУРАЦИИ ---
# Поскольку Conan собрал библиотеки в Release, принудительно 
# используем их для всех остальных конфигураций (Debug, MinSizeRel и т.д.)
if(MSVC)
    set(CMAKE_MAP_IMPORTED_CONFIG_DEBUG Release)
    set(CMAKE_MAP_IMPORTED_CONFIG_RELWITHDEBINFO Release)
    set(CMAKE_MAP_IMPORTED_CONFIG_MINSIZEREL Release)
endif()

# --- ПОИСК БИБЛИОТЕК (ИЗ CONAN) ---
find_package(Drogon CONFIG REQUIRED)
find_package(jwt-cpp CONFIG REQUIRED)
find_package(nlohmann_json CONFIG REQUIRED)

# --- СБОРКА ИСПОЛНЯЕМОГО ФАЙЛА ---
# Перечисляем ВСЕ .cc файлы вашего проекта
add_executable(MyBackend 
    main.cc 
    controllers/AuthController.cc
    controllers/ProfileController.cc
    controllers/ClientController.cc
    controllers/OrderController.cc
     controllers/MenuController.cc 
     controllers/RegisterController.cc
      controllers/ProductController.cc  
    controllers/DeliveryController.cc
     controllers/BookingController.cc   
    controllers/SupplierController.cc
    filters/JwtFilter.cc
    filters/AdminFilter.cc
 "controllers/MenuController.h" "controllers/RegisterController.h" "controllers/DeliveryController.h")

# --- УКАЗАНИЕ ПУТЕЙ К ЗАГОЛОВОЧНЫМ ФАЙЛАМ (.h) ---
# Это позволяет писать #include "models/Order.h" из любой папки
target_include_directories(MyBackend PRIVATE 
    ${CMAKE_CURRENT_SOURCE_DIR}
    ${CMAKE_CURRENT_SOURCE_DIR}/controllers
    ${CMAKE_CURRENT_SOURCE_DIR}/models
    ${CMAKE_CURRENT_SOURCE_DIR}/filters
)

# --- ЛИНКОВКА БИБЛИОТЕК ---
target_link_libraries(MyBackend PRIVATE 
    Drogon::Drogon
    jwt-cpp::jwt-cpp
    nlohmann_json::nlohmann_json
)

# --- АВТОКОПИРОВАНИЕ CONFIG.JSON ---
# Эта команда автоматически скопирует ваш config.json в папку build/Release
# сразу после успешной сборки.
add_custom_command(TARGET MyBackend POST_BUILD
    COMMAND ${CMAKE_COMMAND} -E copy_if_different
    "${CMAKE_CURRENT_SOURCE_DIR}/config.json"
    $<TARGET_FILE_DIR:MyBackend>
)