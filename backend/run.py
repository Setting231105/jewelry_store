# run.py
from app import create_app

app = create_app()

if __name__ == '__main__':
    print('🚀 KHỞI CHẠY JEWELRY STORE BACKEND...')
    print('📍 URL: http://localhost:5000')
    print('📊 Health Check: http://localhost:5000/api/health')
    print('🔑 Demo Account: admin / admin123')
    print('💎 Backend ready for frontend connections!')

    app.run(host='0.0.0.0', port=5000, debug=True)