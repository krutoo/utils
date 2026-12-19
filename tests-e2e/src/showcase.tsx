import { createRoot } from 'react-dom/client';
import { ShowcaseApp } from '@krutoo/showcase';
import { filterValidStories } from '@krutoo/showcase/runtime';
import foundStories from '#found-stories';
import './reset.css';
import '@krutoo/showcase/styles.css';

const { validStories } = filterValidStories(foundStories);

createRoot(document.getElementById('root')!).render(
  <ShowcaseApp stories={validStories} title='@krutoo/utils' />,
);
