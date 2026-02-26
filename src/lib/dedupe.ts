import type { Task } from './database.types';

// Common English stopwords to filter out
const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare', 'ought', 'used',
  'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through',
  'during', 'before', 'after', 'above', 'below', 'between', 'under', 'again', 'further',
  'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both',
  'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
  'own', 'same', 'so', 'than', 'too', 'very', 's', 't', 'just', 'don', 'now', 'i', 'me',
  'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 'yourself',
  'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 'it',
  'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves', 'what', 'which',
  'who', 'whom', 'this', 'that', 'these', 'those', 'am', 'up', 'down', 'out', 'off',
  'over', 'about', 'get', 'make', 'go', 'new', 'review', 'update', 'check', 'task'
]);

/**
 * Tokenize a title into keywords
 * - Converts to lowercase
 * - Splits on non-alphanumeric characters
 * - Removes stopwords
 * - Removes short words (less than 3 chars)
 */
export function tokenizeTitle(title: string): Set<string> {
  const words = title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(word => word.length >= 3 && !STOPWORDS.has(word));
  
  return new Set(words);
}

/**
 * Count overlapping keywords between two sets
 */
export function countKeywordOverlap(keywords1: Set<string>, keywords2: Set<string>): number {
  let overlap = 0;
  for (const word of keywords1) {
    if (keywords2.has(word)) {
      overlap++;
    }
  }
  return overlap;
}

/**
 * Find potential duplicate tasks
 * Returns tasks that have 3+ keyword overlap with the input title
 */
export function findPotentialDuplicates(
  title: string,
  existingTasks: Task[],
  excludeTaskId?: string
): Task[] {
  const inputKeywords = tokenizeTitle(title);
  
  // If the input has fewer than 3 keywords, no duplicates possible
  if (inputKeywords.size < 3) {
    return [];
  }
  
  const duplicates: Task[] = [];
  
  for (const task of existingTasks) {
    // Skip the task being edited
    if (excludeTaskId && task.id === excludeTaskId) {
      continue;
    }
    
    const taskKeywords = tokenizeTitle(task.title);
    const overlap = countKeywordOverlap(inputKeywords, taskKeywords);
    
    if (overlap >= 3) {
      duplicates.push(task);
    }
  }
  
  return duplicates;
}

/**
 * Check if a task title might be a duplicate
 * Use for showing dedupe warning
 */
export function checkForDuplicates(
  title: string,
  existingTasks: Task[],
  excludeTaskId?: string
): {
  isDuplicate: boolean;
  matchingTasks: Task[];
  message?: string;
} {
  const duplicates = findPotentialDuplicates(title, existingTasks, excludeTaskId);
  
  if (duplicates.length === 0) {
    return { isDuplicate: false, matchingTasks: [] };
  }
  
  const taskTitles = duplicates.slice(0, 3).map(t => t.title).join(', ');
  const message = duplicates.length === 1
    ? `Possible duplicate: "${duplicates[0].title}". Add anyway?`
    : `Possible duplicates found: ${taskTitles}. Add anyway?`;
  
  return {
    isDuplicate: true,
    matchingTasks: duplicates,
    message
  };
}
