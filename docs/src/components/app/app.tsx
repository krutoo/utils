import { useEffect, useState } from 'react';
import { ComponentsProvider, PathnameRouting, ShowcaseApp } from '@krutoo/showcase';
import { CodeBlockContext, CodeBlockContextValue } from '@krutoo/showcase/integrations-shiki';
import { filterValidStories } from '@krutoo/showcase/runtime';
import type { Router } from '@krutoo/utils/router';
import { MDXProvider } from '@mdx-js/react';
import { createHighlighter } from 'shiki/bundle/web';
import { CodeBlock } from '#components/code-block/code-block.tsx';
import { Link } from '#components/link/link.tsx';
import foundStories from '#found-stories';
import { withPublicPath } from '../../utils.ts';
import '@krutoo/showcase/styles.css';

export interface AppProps {
  router?: Router;
}

const mdxComponents = {
  pre: CodeBlock,
  a: Link,
};

const showcaseComponents = {
  CodeBlock,
};

const { validStories } = filterValidStories(foundStories);

export function App({ router }: AppProps) {
  const [codeBlockContext, setCodeBlockContext] = useState<CodeBlockContextValue>({
    highlighter: null,
    theme: '',
  });

  useEffect(() => {
    createHighlighter({
      langs: ['sh', 'css', 'js', 'jsx', 'ts', 'tsx', 'json'],
      themes: ['nord'],
    }).then(highlighter => {
      setCodeBlockContext({
        highlighter,
        theme: 'nord',
      });
    });
  }, []);

  return (
    <MDXProvider components={mdxComponents}>
      <ComponentsProvider components={showcaseComponents}>
        <CodeBlockContext value={codeBlockContext}>
          <ShowcaseApp
            stories={validStories}
            storySearch
            title='@krutoo/utils'
            logoSrc={{
              light: withPublicPath('./public/logo.svg'),
              dark: withPublicPath('./public/logo.dark.svg'),
            }}
            defaultStory={{
              pathname: '/main',
            }}
            colorSchemes={{
              enabled: true,
              attributeTarget: 'documentElement',
            }}
            headerLinks={[
              {
                name: 'GitHub',
                href: 'https://github.com/krutoo/utils',
              },
              {
                name: 'NPM',
                href: 'https://www.npmjs.com/package/@krutoo/utils',
              },
            ]}
            router={router}
            routing={new PathnameRouting({ publicPath: import.meta.env.PUBLIC_PATH })}
          />
        </CodeBlockContext>
      </ComponentsProvider>
    </MDXProvider>
  );
}
