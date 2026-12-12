import Markdown from 'react-markdown';
import styles from './reader.module.css';

export function ReviewBody({ content }: { content: string }) {
  return (
    <div className={styles.prose}>
      <Markdown skipHtml components={{ h1: 'h2' }}>{content}</Markdown>
    </div>
  );
}
