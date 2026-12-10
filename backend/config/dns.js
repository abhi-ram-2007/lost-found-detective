
const dns = require("dns");

// Use reliable public DNS resolvers
dns.setServers([
    "8.8.8.8",
    "1.1.1.1"
]);

console.log("Custom DNS servers configured");
