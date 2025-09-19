import Link from 'next/link';
import Head from 'next/head';

export default function Custom404() {
  return (
    <>
      <Head>
        <title>404 - ไม่พบหน้าที่คุณต้องการ | POP MART Thailand</title>
      </Head>
      
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="mb-8">
            <div className="text-6xl font-bold text-red-600 mb-4">404</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">ไม่พบหน้าที่คุณต้องการ</h1>
            <p className="text-gray-600">หน้าที่คุณกำลังมองหาไม่มีอยู่หรือถูกย้ายไปแล้ว</p>
          </div>
          
          <div className="space-y-4">
            <Link href="/" className="inline-block bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors font-medium">
              กลับหน้าแรก
            </Link>
            
            <div className="flex justify-center space-x-4 text-sm">
              <Link href="/products" className="text-red-600 hover:text-red-700">
                สินค้าทั้งหมด
              </Link>
              <span className="text-gray-300">|</span>
              <Link href="/favorites" className="text-red-600 hover:text-red-700">
                รายการโปรด
              </Link>
              <span className="text-gray-300">|</span>
              <Link href="/chat" className="text-red-600 hover:text-red-700">
                แชท
              </Link>
            </div>
          </div>
          
          <div className="mt-8 text-xs text-gray-500">
            หากคุณคิดว่านี่เป็นข้อผิดพลาด กรุณาติดต่อทีมงานของเรา
          </div>
        </div>
      </div>
    </>
  );
}