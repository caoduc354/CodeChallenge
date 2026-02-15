/**
 * Problem 4: Three unique implementations of sum_to_n
 * Sum of integers from 1 to n: sum_to_n(5) === 1 + 2 + 3 + 4 + 5 === 15
 * 
 * @author Nguyen Anh Duc - Backend Developer
 */

/**
 * Implementation A: Mathematical Formula (Gauss Formula)
 * Uses the arithmetic series formula: n * (n + 1) / 2
 * 
 * Time Complexity: O(1) - constant time, single calculation
 * Space Complexity: O(1) - no additional memory needed
 * 
 * This is the most efficient approach - no iteration required.
 */
function sum_to_n_a(n: number): number {
  return (n * (n + 1)) / 2;
}

/**
 * Implementation B: Iterative Loop
 * Uses a for loop to accumulate the sum
 * 
 * Time Complexity: O(n) - linear time, iterates n times
 * Space Complexity: O(1) - only uses a single accumulator variable
 * 
 * Simple and readable, but less efficient than the formula for large n.
 */
function sum_to_n_b(n: number): number {
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    sum += i;
  }
  return sum;
}

/**
 * Implementation C: Recursion
 * Uses recursive calls to sum from n down to 1
 * 
 * Time Complexity: O(n) - linear time, n recursive calls
 * Space Complexity: O(n) - linear space due to call stack
 * 
 * Elegant but least efficient due to stack overhead.
 * Risk of stack overflow for very large n.
 */
function sum_to_n_c(n: number): number {
  if (n <= 0) return 0;
  return n + sum_to_n_c(n - 1);
}

// Export for testing
export { sum_to_n_a, sum_to_n_b, sum_to_n_c };
