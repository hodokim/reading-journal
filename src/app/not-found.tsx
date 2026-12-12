import Link from 'next/link';
import styles from './reader.module.css';

export default function NotFound() {
  return <div className={styles.detail}>
    <h1>글을 찾을 수 없습니다</h1>
    <Link className={styles.back} href="/#archive">글 목록으로</Link>
  </div>;
}
