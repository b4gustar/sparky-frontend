import { ScrollViewStyleReset } from "expo-router/html";
import { type PropsWithChildren } from "react";

// Root HTML for the web version. Native apps don't use this file.

// Приложение сделано под телефон: на широком экране показываем его колонкой по центру,
// а не растягиваем поля и кнопки на весь монитор. На телефоне правило не срабатывает.
const DESKTOP_FRAME = `
@media (min-width: 640px) {
  html, body { background: #F7F3EC; }
  #root {
    width: 100%;
    max-width: 480px;
    margin: 0 auto;
    position: relative;
    overflow: hidden;
    background: #FFFFFF;
    box-shadow: 0 0 0 1px #ECE6DB, 0 24px 64px rgba(21, 23, 29, 0.08);
  }
}`;
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ru">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Sparky — учёба интереснее игр</title>
        <meta
          name="description"
          content="Sparky — приложение для детей 8–16 лет: программирование, ИИ и дизайн. Уроки, тесты, кот-наставник Sparky и Спарки — награда за успехи в учёбе."
        />
        <meta name="theme-color" content="#FF8A00" />
        {/* «На экран „Домой“» on iPhone and «Установить» on Android: the cat icon and the name Sparky. */}
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Sparky" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: DESKTOP_FRAME }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
