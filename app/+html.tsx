import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';

export default function Root({ children }: React.PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#094a46" />
        <title>Weather Sunscreen</title>
        <ScrollViewStyleReset />
        {headNodes}
        <style>{`
          @supports (height: 100dvh) { #root { height: 100dvh; } }
          #root :is([role="button"], [role="tab"], [role="link"], [role="switch"]) {
            touch-action: manipulation;
            user-select: none;
            -webkit-user-select: none;
          }
          #root input[role="switch"] { height: 48px; top: -12px; bottom: auto; }
          #root :focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }
          @media (hover: hover) and (pointer: fine) {
            #root :is([role="button"], [role="link"], [role="tab"]):not([aria-disabled="true"]):hover {
              box-shadow: inset 0 0 0 2px color-mix(in srgb, currentColor 28%, transparent);
            }
          }
          @media (prefers-reduced-motion: reduce) {
            #root :has(> input[role="switch"]) > div { transition: none; }
          }
        `}</style>
      </head>
      <body {...bodyAttributes}>{children}{bodyNodes}</body>
    </html>
  );
}
