import { useRef } from 'react';
import { useDragAndDrop } from '@krutoo/utils/react-dom';
import { DemoBanner } from '#components/demo-banner/demo-banner.tsx';
import styles from './use-drag-and-drop-demo.m.css';

function Draggable() {
  const ref = useRef<HTMLDivElement>(null);

  useDragAndDrop(ref, {
    onGrab(event) {
      event.target.style.position = 'absolute';
      event.target.style.top = `${event.offset.y}px`;
      event.target.style.left = `${event.offset.x}px`;
    },
    onMove(event) {
      event.target.style.top = `${event.offset.y}px`;
      event.target.style.left = `${event.offset.x}px`;
    },
  });

  return (
    <div ref={ref} className={styles.block}>
      <span>
        This block is <b>draggable</b>
      </span>
    </div>
  );
}

export function UseDragAndDropDemo() {
  return (
    <DemoBanner className={styles.banner}>
      <Draggable />
    </DemoBanner>
  );
}
