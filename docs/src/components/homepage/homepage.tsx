import { useContext, useEffect, useRef, useState } from 'react';
import { ColorSchemesContext } from '@krutoo/showcase/runtime-showcase';
import { wait } from '@krutoo/utils';
import { useResize } from '@krutoo/utils/react';
import classNames from 'classnames';
import { Check, Copy, Dice5 } from 'lucide-react';
import { Link } from '#components/link/link.tsx';
import { withPublicPath } from '../../utils.ts';
import { DemoParticles } from './demo-particles.ts';
import styles from './homepage.m.css';

export function Homepage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const [size, setSize] = useState(() => ({ width: 0, height: 0 }));
  const content = 'npm add @krutoo/utils';
  const { colorScheme } = useContext(ColorSchemesContext);
  const demoRef = useRef<DemoParticles>(null);

  const handleCopy = () => {
    if (!copied) {
      navigator.clipboard
        .writeText(content)
        .then(() => setCopied(true))
        .catch(() => {});
    }
  };

  useResize(rootRef, ({ target }) => {
    const { width, height } = target.getBoundingClientRect();

    setSize({ width, height });
  });

  useEffect(() => {
    if (copied) {
      wait(2000).then(() => setCopied(false));
    }
  }, [copied]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext?.('2d');

    if (!canvas || !context) {
      return;
    }

    const mouse = {
      x: canvas.width / 2,
      y: canvas.height / 2,
    };

    const handleMouseMove = (event: MouseEvent) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    };

    window.addEventListener('mousemove', handleMouseMove);

    const demoCtx = {
      canvas,
      context,
      mouse,
      colorScheme,
    };
    const demo = new DemoParticles(demoCtx);

    demoRef.current = demo;

    let lastTime = performance.now();
    let enabled = true;

    const loop = () => {
      const now = performance.now();
      const delta = now - lastTime;

      if (delta > 1000 / 60) {
        lastTime = now;
        demo.update(demoCtx);
        context.clearRect(0, 0, canvas.width, canvas.height);
        demo.render(demoCtx);
      }

      if (enabled) {
        requestAnimationFrame(loop);
      }
    };

    loop();

    return () => {
      enabled = false;
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [size, colorScheme]);

  return (
    <div ref={rootRef} className={styles.root}>
      <canvas ref={canvasRef} className={styles.canvas} {...size}></canvas>
      <div className={styles.bar}></div>
      <div className={styles.main}>
        <div className={styles.field}>
          <span className={styles.fieldContent}>{content}</span>
          <button
            className={styles.iconButton}
            disabled={copied}
            onClick={handleCopy}
            aria-label={copied ? 'Copied' : 'Copy'}
          >
            {copied ? <Check size={24} /> : <Copy size={24} />}
          </button>
        </div>
        <div className={styles.links}>
          <Link
            className={classNames(styles.link, 'appearance-button')}
            href={withPublicPath('./about')}
          >
            Docs
          </Link>
          <Link
            className={classNames(styles.link, styles.secondary, 'appearance-button')}
            href='https://github.com/krutoo/utils'
            target='_blank'
            rel='noreferrer'
          >
            GitHub
          </Link>
        </div>
      </div>
      <div className={styles.bar}>
        <button
          className={styles.iconButton}
          disabled={copied}
          onClick={() => {
            if (demoRef.current) {
              demoRef.current.controls.follow = !demoRef.current.controls.follow;
            }
          }}
        >
          <Dice5 size={24} />
        </button>
      </div>
    </div>
  );
}
