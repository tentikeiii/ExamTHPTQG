import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "THPTQG LMS - Luyện thi trực tuyến",
  description: "Nền tảng học tập và luyện thi THPTQG môn Toán, Lý, Hóa",
  icons: {
    icon: "/logoweblms.png",
    shortcut: "/logoweblms.png",
    apple: "/logoweblms.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi" className="bg-background">
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  )
}