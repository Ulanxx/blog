export interface ChapterLike {
  position: number;
}

/** 按 position 升序排序章节，position 相同保持稳定。 */
export function sortChapters<T extends ChapterLike>(
  chapters: readonly T[],
): T[] {
  return [...chapters].sort((a, b) => a.position - b.position);
}

/** 已读章节数达到总章节数即视为整课完成。 */
export function isDocumentCourseComplete(
  totalChapters: number,
  readChapterIds: readonly string[],
): boolean {
  if (totalChapters <= 0) {
    return false;
  }
  return readChapterIds.length >= totalChapters;
}

/** 把某章加入已读列表并去重，返回新数组。 */
export function markChapterRead(
  readChapterIds: readonly string[],
  chapterId: string,
): string[] {
  if (readChapterIds.includes(chapterId)) {
    return [...readChapterIds];
  }
  return [...readChapterIds, chapterId];
}
