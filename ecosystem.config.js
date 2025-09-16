module.exports = {
  apps: [{
    name: 'fashion-shop',
    script: 'server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development',
      PORT: 3000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    // Cấu hình restart
    watch: false,
    max_memory_restart: '1G',
    
    // Cấu hình logs
    log_file: './logs/combined.log',
    out_file: './logs/out.log',
    error_file: './logs/error.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    
    // Cấu hình advanced
    node_args: '--max-old-space-size=1024',
    max_restarts: 10,
    min_uptime: '10s',
    
    // Environment variables
    env_file: '.env'
  }]
};