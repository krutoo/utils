import { ReactNode, useRef, useState } from 'react';
import { CodeBlock as ShikiCodeBlock } from '@krutoo/showcase/integrations-shiki';
import { useIsomorphicLayoutEffect } from '@krutoo/utils/react';
import styles from './code-block.m.css';

export interface CodeBlockProps {
  title?: string;
  children?: ReactNode;
}

export function CodeBlock({ title, children }: CodeBlockProps) {
  const [background, setBackground] = useState<string | undefined>(undefined);
  const blockRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const block = blockRef.current;

    if (!block) {
      return;
    }

    const sync = () => {
      const pre = block.children[0];

      if (pre) {
        setBackground(getComputedStyle(pre).backgroundColor);
      }
    };

    const observer = new MutationObserver(sync);

    observer.observe(block, {
      childList: true,
      subtree: true,
    });

    sync();

    return () => {
      observer.disconnect();
    };
  }, [children]);

  return (
    <div className={styles.root} style={{ background }}>
      {title && <div className={styles.header}>{title}</div>}
      <ShikiCodeBlock rootRef={blockRef} className={styles.block}>
        {children}
      </ShikiCodeBlock>
    </div>
  );
}
