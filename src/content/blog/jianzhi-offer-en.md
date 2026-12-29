---
title: 'Coding Interviews (Go Edition) - Arrays'
publishDate: '2024-09-07T23:43:34'
updatedDate: '2024-09-07T23:43:34'
description: 'Array problems from Coding Interviews (Jianzhi Offer), solved in Go with approaches and code.'
tags:
  - 'go'
  - 'arrays'
  - 'algorithms'
  - 'notes'
draft: false
language: 'English'
link: 'jianzhi-offer'
aiSummary: 'This post collects 19 array problems from Coding Interviews (Jianzhi Offer) with Go solutions, covering two pointers, binary search, dynamic programming, merge sort, heaps, quickselect and bit manipulation. Each problem includes the statement, the key idea with complexity notes, and complete Go code. It serves as a compact revision sheet for common array interview patterns.'
---

# Coding Interviews (Go Edition) - Arrays

### 1. Two Numbers with Sum S

Given an increasingly sorted array and a number S, find two numbers in the array whose sum is exactly S. If there are multiple pairs whose sum equals S, output the pair with the smallest product.

For each test case, output the two numbers, the smaller one first.

- Approach: two pointers, i := 0, j := length - 1

```go
func findNumbersWithSum(a []int, sum int) []int {
  result := []int{}
  length := len(a)

  if length == 0 {
    return result
  }

  i := 0
  j := length - 1
  for i < j {
    if a[i]+a[j] == sum {
      result = append(result, i, j)
      break
    }
    if a[i]+a[j] < sum {
      i++
    }
    if a[i]+a[j] > sum {
      j--
    }
  }

  return result
}
```

### 2. Continuous Positive Sequences with Sum S

Xiaoming loves math. One day, while doing his math homework, he was asked to compute the sum of 9~16, and he immediately wrote down the correct answer: 100. But he was not satisfied with that. He wondered how many continuous positive sequences sum to 100 (with at least two numbers). Before long, he found another continuous sequence summing to 100: 18, 19, 20, 21, 22.

Now the problem is handed to you: can you also quickly find all continuous positive sequences with sum S?

Output description:

Output all continuous positive sequences with sum S. Within a sequence, numbers are in ascending order; sequences are ordered by their starting number ascending.

- Approach: two pointers: cur := (low + high) * (high - low + 1) / 2; cur is positively correlated with high and negatively correlated with low.

```go
func findContinuousSequence(sum int) [][]int {
   result := [][]int{}
   low := 1
   high := 2

   for low < high {

      cur := (low + high) * (high - low + 1) / 2
      if cur == sum {
         temp := []int{}
         for i := low; i <= high; i++ {
            temp = append(temp, i)
         }
         result = append(result, temp)
         low++
      }
      if cur < sum {
         high++
      }
      if cur > sum {
         low++
      }
   }
   return result
}
```

### 3. Maximum Sum of a Continuous Subarray

HZ occasionally tries to fool non-computer-science students with professional problems. Today, after a test team meeting, he spoke up again: in the old one-dimensional pattern recognition, one often needs to compute the maximum sum of a continuous vector. When the vector is all positive, the problem is easy; but if the vector contains negative numbers, should some negative number be included, hoping the positive numbers next to it will make up for it? For example: {6,-3,-2,7,-15,1,2,2}, the maximum sum of a continuous vector is 8 (from index 0 to index 3). Given an array, return the maximum sum of its continuous subsequence. Will you be fooled by him? (The vector length is at least 1)

- Approach: DP / optimized DP

```go
// Using a DP table
func maxSubArray(nums []int) int {
    length := len(nums)
    dp := make([]int, length)
    dp[0] = nums[0]
    ans := dp[0]
    for i := 1; i < length; i++ {
        if dp[i-1] > 0 {
            dp[i] = dp[i-1] + nums[i]
        } else {
            dp[i] = nums[i]
        }
        if ans < dp[i] {
            ans = dp[i]
        }
    }
    return ans
}

// Optimized DP, saving space complexity
func maxSubArray(nums []int) int {
		length := len(nums)
    sum = nums[0]
    ans := dp[0]
  for i := 1; i < length; i++ {
        if sum > 0 {         // Here sum corresponds to dp[i-1]
            sum += nums[i]   // After the update, sum represents dp[i]
        } else {
            sum = nums[i]    // After the update, sum represents dp[i]
        }

        if ans < sum {
            ans = sum
        }
    }
    return ans
}
```

### 4. Number of Occurrences in a Sorted Array

Count how many times a number appears in a sorted array.

When you see a sorted array, think binary search.

First find the first occurrence of k, then the last occurrence of k, and compute the count from the indices.

- Approach: binary search on a monotonically increasing array

```go
func getNumberOfK(num []int, k int) int {
  length := len(num)
  firstK := getFirstK(num, k, 0, length-1)
  lastK := getLastK(num, k, 0, length-1)
  if firstK != -1 && lastK != -1 {
    return lastK - firstK + 1
  }
  return 0
}

func getFirstK(num []int, k int, start int, end int) int {
  if start > end {
    return -1
  }
  mid := (start + end) / 2
  if num[mid] > k {
    return getFirstK(num, k, start, mid-1)
  } else if num[mid] < k {
    return getFirstK(num, k, mid+1, end)
  } else if mid-1 >= 0 && num[mid-1] == k {
    return getFirstK(num, k, start, mid-1)
  } else {
    return mid
  }
}

func getLastK(num []int, k int, start int, end int) int {
  length := len(num)
  mid := (start + end) / 2
  for start <= end {
    if num[mid] > k {
      end = mid - 1
    } else if num[mid] < k {
      start = mid + 1
    } else if mid+1 <= length-1 && num[mid+1] == k {
      start = mid + 1
    } else {
      return mid
    }
    mid = (start + end) / 2
  }
  return -1
}

```

### 5. Numbers That Appear Only Once in an Array

In an integer array, except for two numbers, every other number appears twice. Write a program to find those two numbers that appear only once.

The obvious approach is a hash table, but this problem tests XOR knowledge: different bits give 1, same bits give 0, and 0 XOR any number equals the number itself.

Simply put, starting from 0, XOR-ing a number is like adding it, and XOR-ing it again is like subtracting it back off; what remains at the end is the uniquely occurring number.

- Approach: bit operations; two identical numbers XOR to 0, and 0 XOR any number is the number itself

```go
func singleNumber(nums []int) int {
    result := 0
    for _, x := range nums {
        result ^= x
    }
    return result
}

```

### 6. Minimum Number in a Rotated Array!

Moving the first several elements of an array to the end of the array is called a rotation of the array.

Given a rotation of a non-decreasingly sorted array, output the minimum element of the rotated array.

For example, the array {3,4,5,1,2} is a rotation of {1,2,3,4,5}, and its minimum value is 1.

NOTE: All given elements are greater than 0; if the array size is 0, return 0.

- Approach: binary search

```go
func minNumberInRotateArray(rotate []int) int {
   length := len(rotate)
   if length == 0 {
      return 0
   }
   if length == 1 {
      return rotate[0]
   }
   for i := 0; i < length-1; i++ {

      if rotate[i] > rotate[i+1] {
         return rotate[i+1]
      } else {
         if i == length-2 {
            return rotate[0]
         }
      }
   }
   return 0
}
```

```go
func minNumberInRotateArray(rotate []int) int {
   length := len(rotate)
   if length == 0 {
      return 0
   }
   if length == 1 {
      return rotate[0]
   }
   low := 0
   high := length - 1
   for low < high {
      mid := (low + high) / 2

      if rotate[mid] > rotate[high] {
         low = mid + 1
      } else if rotate[mid] < rotate[high] {
         high = mid
      } else if rotate[mid] == rotate[high] {
         high--
      }
   }
   return rotate[low]
}
```

### 7. Inverse Pairs in an Array

For two numbers in an array, if the earlier number is greater than the later number, the two numbers form an inverse pair. Given an array, find the total number of inverse pairs P in the array, and output the result of P modulo 1000000007, i.e. output P % 1000000007.

Input description:

The problem guarantees that the input array contains no duplicate numbers.

Data range:

For 50% of the data, size <= 10^4

For 75% of the data, size <= 10^5

For 100% of the data, size <= 2*10^5

- Example:

Input

> 1,2,3,4,5,6,7,0

Output

> 7

- Approach: merge sort.
- mergeSort does two things: it sorts the elements in nums[l,r], and it counts the inverse pairs during the merge sort process.
- How does merge sort count inverse pairs? The merge sort process: to make the whole array ordered, first make the left half and the right half ordered, then merge the two ordered arrays. The left and right halves are each treated as an array and processed recursively the same way, until an array has only one element. The key part is merging the two ordered arrays. lptr and rPtr are the two pointers during the merging of the ordered arrays. The number currently pointed to by lPtr is smaller than the one at rPtr, but larger than the other numbers in RR[0 ... rPtr - 1]. Those other numbers in [0 ... rPtr - 1] should have been placed to the left of the number at lPtr, but they ended up on its right, so this contributes rPtr inverse pairs.

```go
func reversePairs(nums []int) int {
    return mergeSort(nums, 0, len(nums)-1)
}


func mergeSort(nums []int, l, r int) int {
    if l >= r {
        return 0
    }

    mid := l + (r-l)/2
    cnt := mergeSort(nums, l, mid) + mergeSort(nums, mid+1, r)
    tmp := []int{}
    l1, r1 := l, mid+1
    for l1 <= mid && r1 <= r {
        if nums[l1] <= nums[r1] {
            cnt += r1 - (mid+1)
            tmp = append(tmp, nums[l1])
            l1++
        } else {
            tmp = append(tmp, nums[r1])
            r1++
        }
    }
    for ; l1 <= mid; l1++ {
        cnt += r+1 - (mid+1)
        tmp = append(tmp, nums[l1])
    }
    for ; r1 <= r; r1++ {
        tmp = append(tmp, nums[r1])
    }
    for i := l; i <= r; i++ {
        nums[i] = tmp[i-l]
    }
    return cnt
}
```

### 8. The Smallest K Numbers

Given n integers, find the smallest K numbers among them. For example, given the 8 numbers 4,5,1,6,2,7,3,8, the smallest 4 numbers are 1,2,3,4.

- Approach: Method 1: sort, then take the first k numbers, O(nlogn), O(1). Method 2: heap sort, O(nlogk), O(k). Method 3: quicksort divide-and-conquer idea, O(n), O(1)

```go
func getLeastNumbers(input []int, k int) []int {
   if len(input) == 0 || k <= 0 {
      return nil
   }
   if k >= len(input) {
      return input
   }
   sort.Ints(input)
   return input[0 : k-1]
}

// getLeastNumbers uses a heap to implement a max-heap, then uses the max-heap to get the smallest k numbers
func getLeastNumbers(arr []int, k int) []int {
	if k == 0 || len(arr) == 0 {
		return []int{}
	}
	d := &IntHeap{}
	heap.Init(d)
	for _, v := range arr {
		if d.Len() < k {
			heap.Push(d, v)
		} else {
			if (*d)[0] > v {
				heap.Pop(d)
				heap.Push(d, v)
			}
		}
	}
	return *d
}

// IntHeap heap demo: using heap to implement max/min heaps requires implementing 5 methods: Len, Less, Swap, Push, Pop. The first three are the sort interface, the latter two are added by the heap interface
type IntHeap []int

func (h *IntHeap) Len() int {
	return len(*h)
}

// Less defines the comparison rule. For a max-heap, Less returns "less" when the value is greater
func (h *IntHeap) Less(i, j int) bool {
	return (*h)[i] > (*h)[j]
}

func (h *IntHeap) Swap(i, j int) {
	(*h)[i], (*h)[j] = (*h)[j], (*h)[i]
}

func (h *IntHeap) Push(x interface{}) {
	*h = append(*h, x.(int))
}

func (h *IntHeap) Pop() interface{} {
	old := *h
	n := len(old)
	x := old[n-1]
	*h = old[:n-1]
	return x
}

func getLeastNumbers(arr []int, k int) []int {
    if len(arr) == 0 || k <= 0 {
        return []int{}
    }
    return quickSearch(arr, 0, len(arr)-1, k)

}

// quickSearch partitions the elements in arr[i,j] with pivot=arr[i], and compares the returned index t with k-1: if equal, return arr[:k]; if the index is less than k-1, recursively quickSearch [t+1,j]; if the index is greater than k-1, recursively quickSearch [i,t-1].
func quickSearch(arr []int, i, j, k int) []int {
    t := partition(arr, i, j)
    if t == k-1 {
        return arr[:k]
    }
    if t < k-1 {
        return quickSearch(arr, t+1, j, k)
    }
    return quickSearch(arr, i, t-1, k)
}


// partition function: partitions the elements at positions [i,j] in nums, with pivot being the first element nums[i]. The result modifies nums in place: elements greater than the pivot are all to the right of the pivot, and elements smaller than the pivot are all to the left of the pivot. It returns the pivot index.
func partition(nums []int,i,j int) int {
    l,m,r:=i,i,j
    for l<r {
        for l<r && nums[r]>=nums[m] {
            r--
        }
        for l<r && nums[l]<=nums[m] {
            l++
        }
        if l<r {
            nums[l],nums[r]=nums[r],nums[l]
        }
    }
    nums[m],nums[l]=nums[l],nums[m]

    return l
}
```

### 9. Number Appearing More Than Half the Time in an Array

One number in the array appears more than half the length of the array; find that number.

You may assume the array is non-empty and that the given array always contains a majority element.

Example 1:

Input: [1, 2, 3, 2, 2, 2, 5, 4, 2]
Output: 2

Constraints:

1 <= array length <= 50000

- Approach: Method 1: hash, O(n), O(n); Method 2: Boyer-Moore voting algorithm,

- Voting algorithm: maintain a candidate majority element `candidate` and its occurrence count `count`. Initially candidate can be any value and count is 0; iterate over all elements in the array nums. For each element x, before judging x, if count=0, first assign x's value to candidate, then judge x:

  - If x equals candidate, increment the counter count by 1;

  - If x does not equal candidate, decrement the counter count by 1.

  After the iteration finishes, candidate is the majority element of the whole array.

- O(n), O(1)

```go
func majorityElement(nums []int) int {
    mp := make(map[int]int)
    for _, item := range nums {
        mp[item]++
        if mp[item] > len(nums)/2 {
            return item
        }
    }
    return 0
}

func majorityElement(nums []int) int {
  candidate, count := 0, 0
  for _, num := range nums {
    if count == 0 {
      candidate = num
      count++
      break
    }
    if cadidate == num {
      count++
    } else {
      count--
    }
  }
  return cadidate
}
```

### 10. Arrange the Array into the Smallest Number

Given an array of positive integers, concatenate all the numbers in the array into one number, and print the smallest number that can be formed. For example, given the array {3, 32, 321}, the smallest number that these three numbers can form is 321323.

- Approach: sorting algorithm with a modified sorting rule, O(nlogn), O(n)
- Let the strings of any two numbers in the array nums be x and y; then define the sorting comparison rule as:
  - If the concatenated string x + y > y + x, then x is "greater than" y; conversely, if x + y < y + x, then x is "less than" y;
  - x being "less than" y means: after sorting, x should be to the left of y in the array; "greater than" is the opposite.

```go
func minNumber(nums []int) string {
    sort.Slice(nums, func(i, j int) bool {
        m := strconv.Itoa(nums[i]) + strconv.Itoa(nums[j])
        n := strconv.Itoa(nums[j]) + strconv.Itoa(nums[i])
        return m < n
    })
    ans := ""
    for _, item := range nums {
        ans += strconv.Itoa(item)
    }
    return ans
}
```

### 11. Duplicate Number in an Array

In an array of length n, all numbers are in the range 0 to n-1. Some numbers in the array are duplicated, but we do not know how many numbers are duplicated, nor how many times each number is duplicated. Find any one duplicated number in the array. For example, if the input is an array of length 7, {2,3,1,0,2,5,3}, the corresponding output is the first duplicated number, 2.

- Approach: use a hash to implement it; during iteration, use the element as the key stored in a map, and when a duplicate element appears, the key is found to already exist, so output the element. O(n), O(n)

- The numbers in the array are in the range 0 ~ n-1, so we can use the existing array to set flags: after a number is visited, add n to the number at the corresponding position; later, when the same number is encountered again, the number at the corresponding position will already be greater than or equal to n, so just return that number directly. This way no extra array or map is needed, but the original array must be modified. O(n), O(1)

```go
// Hash table
func findRepeatNumber(nums []int) int {
    mp := make(map[int]int)
    for _, item := range nums {
        mp[item]++
        if mp[item] > 1 {
            return item
        }
    }
    return -1
}

// In-place array modification
func findRepeatNumber(nums []int) int {
    length := len(nums)
    for _, x := range nums {
        if x >= length {
            x -= length
        }
        if nums[x] >= length {
            return x
        }
        nums[x] += length
    }
    return -1
}

```

### 12. Maximum Value in a Sliding Window

Given an array and the size of a sliding window, find the maximum value in each sliding window.

Given an array nums and a sliding window size k, find the maximum value in each sliding window.

Example:

Input: nums = [1,3,-1,-3,5,3,6,7], and k = 3
Output: [3,3,5,5,6,7]
Explanation:

Sliding window position | Maximum value

---

[1 3 -1] -3 5 3 6 7 | 3
1 [3 -1 -3] 5 3 6 7 | 3
1 3 [-1 -3 5] 3 6 7 | 5
1 3 -1 [-3 5 3] 6 7 | 5
1 3 -1 -3 [5 3 6] 7 | 6
1 3 -1 -3 5 [3 6 7] | 7

Note:

You may assume k is always valid; when the input array is non-empty, 1 ≤ k ≤ the size of the input array.

- Approach:
  - Method 1: brute force; there are n-k+1 windows in total, and finding the maximum of each window gives a time complexity of O((n-k+1)k) = O(nk).
  - Method 2:

```go
func maxInWindows(nums []int, k int) []int {
   length := len(nums)
   if length == 0 || k <= 0 || length < k {
      return nil
   }
   var result []int

   for i := 0; i <= length-k; i++ {
      if k == 1 {
         return nums
      }

      temp := nums[i]
      for j := i+1; j < i+k; j++ {
         if nums[j] > temp {
            temp = nums[j]
         }
      }
      result = append(result, temp)
   }
   return result
}

```

### 13. Construct the Product Array

[Construct the Product Array](https://leetcode.cn/problems/gou-jian-cheng-ji-shu-zu-lcof/)

Given an array A[0,1,...,n-1], construct an array B[0,1,...,n-1] where the value of B[i] is the product of the elements in array A other than the one at index i, i.e. B[i] = A[0]×A[1]×...×A[i-1]×A[i+1]×...×A[n-1]. Division must not be used.

Example:

Input: [1,2,3,4,5]
Output: [120,60,40,30,24]

Note:

The product of all elements will not overflow a 32-bit integer
a.length <= 100000

- Approach: Method 1: first multiply all elements in the array together, then when iterating to an element, simply divide by that element; but if the array contains 0, this fails.
  - Method 2: build left and right product lists by traversing the array twice to get the two product lists L[i] and R[i], where L[i] = L[i-1]*a[i] for i in [1,n-1], and R[i] = R[i+1]*a[i] for i in [n-2,0], going from back to front. O(n), O(n)
  - Method 3: building on Method 2, share the result array with L[i] and drop R[i], creating R dynamically instead. Specifically, first initialize res[i] to L[i], then R = R * a[i], res[i] = res[i]*R; as R updates, res[i] updates along with it. O(n), O(1)

```go
func constructArr(a []int) []int {
    if len(a) == 0 {
        return []int{}
    }
    aLen := len(a)
    L, R, res := make([]int, aLen), make([]int, aLen), make([]int, aLen)
    L[0], R[aLen-1] = 1, 1
    for i := 1; i < aLen; i++{
        L[i] = L[i-1] * a[i-1]
        R[aLen-1-i] = R[aLen-i] * a[aLen-i]
    }
    for i := 0; i < aLen; i++ {
        res[i] = L[i] * R[i]
    }
    return res
}

func constructArr(a []int) []int {
    if len(a) == 0 {
        return []int{}
    }
    aLen := len(a)
    res := make([]int, aLen)
    res[0] = 1
    for i := 1; i < aLen; i++{
        res[i] = res[i-1] * a[i-1]
    }
    R := 1
    for i := aLen-2; i >= 0; i-- {
        R = R * a[i+1]
        res[i] = res[i] * R
    }
    return res
}
```

### 14. Searching in a 2D Array

In a 2D array (where each 1D array has the same length), each row is sorted in increasing order from left to right, and each column is sorted in increasing order from top to bottom. Write a function that, given such a 2D array and an integer, determines whether the array contains that integer.

- Approach: traverse the array starting from the top-right element; if it is greater than the target element, move left; if it is smaller than the target element, move down; continue until found or the whole array has been traversed. O(n), O(1)

```go
func searchMatrix(matrix [][]int, target int) bool {
    if matrix == nil || len(matrix[0]) < 1  {
        return false
    }

    row := 0
    col := len(matrix[0]) - 1

    // Start from the top-right element: move left if greater than the target, move down if smaller than the target, until found or the whole array is traversed
    for row <= len(matrix) - 1 && col >= 0 {
        if matrix[row][col] > target {
            col --
        } else if  matrix[row][col] < target {
            row ++
        } else {
            return true
        }
    }

    return false
}

```

### 15. Print a Matrix Clockwise

Given a matrix, print every number in clockwise order from the outside in.

Example 1:

Input: matrix = [[1,2,3],[4,5,6],[7,8,9]]
Output: [1,2,3,6,9,8,7,4,5]
Example 2:

Input: matrix = [[1,2,3,4],[5,6,7,8],[9,10,11,12]]
Output: [1,2,3,4,8,12,11,10,9,5,6,7]

- Approach: traverse the array in order from left to right, top to bottom, right to left, and bottom to top, using four pointers l, r, t, b to bound the traversal range. The traversal is cyclic, and the four pointers are updated once per cycle. O(mn), O(1)

![image](image20220607211544.png)

```go
func spiralOrder(matrix [][]int) []int {
    if len(matrix) == 0 {
        return []int{}
    }
    m, n := len(matrix), len(matrix[0])
    ans := make([]int, 0)
    l, r, t, b := 0, n-1, 0, m-1
    for l <= r && t <= b {
        for i := l; i <= r; i++ {
            ans = append(ans, matrix[t][i])
        }
        for i := t+1; i <= b; i++ {
            ans = append(ans, matrix[i][r])
        }
      	if b > t {  // Note: traversing right-to-left requires b>t, otherwise it may repeat the same row as the left-to-right traversal
            for i := r-1; i >= l; i-- {
                ans = append(ans, matrix[b][i])
            }
        }
        if l < r {  // Note: traversing bottom-to-top requires l<r, otherwise it may repeat the same column as the top-to-bottom traversal
            for i := b-1; i >= t+1; i-- {
                ans = append(ans, matrix[i][l])
            }
        }
        l++
        r--
        t++
        b--
    }
    return ans
}
```

### 16. [Straight in Playing Cards](https://leetcode.cn/problems/bu-ke-pai-zhong-de-shun-zi-lcof/)

Draw 5 cards at random from several decks of playing cards and determine whether they form a straight, i.e. whether the 5 cards are consecutive. 2–10 are their own values, A is 1, J is 11, Q is 12, K is 13, and the big and small jokers are 0 and can be treated as any number. A cannot be treated as 14.

Example 1:

Input: [1,2,3,4,5]
Output: True

Example 2:

Input: [0,0,1,2,5]
Output: True

Constraints:

The array length is 5

The array values are in [0, 13].

- Approach: the **sufficient condition** for 5 cards to form a straight is as follows:
  - Except for the jokers, all cards have no duplicates;
  - Let the largest card among the 5 be max and the smallest be min (excluding jokers); then we need: max - min < 5
- Use a map to check for duplicates, and mark the maximum and minimum values with ma and mi during traversal.
- O(1), O(1); both mp and nums have only 5 numbers, so O(5) = O(1)

```go
func isStraight(nums []int) bool {
    mp := make(map[int]int)
    mi,ma := 20, -1
    for _, item := range nums {
        if item == 0 {
            continue
        }
        mp[item]++
        if mp[item] > 1 {
            return false
        }
        if item > ma {
            ma = item
        }
        if item < mi {
            mi = item
        }
    }
    return ma - mi < 5
}
```

### 17. Reorder the Array So Odd Numbers Come Before Even Numbers

Given an integer array, implement a function that reorders the numbers in the array so that all odd numbers are in the first half of the array and all even numbers are in the second half.

Example:

Input: nums = [1,2,3,4]
Output: [1,3,2,4]
Note: [3,1,2,4] is also one of the correct answers.

Note:

0 <= nums.length <= 50000
0 <= nums[i] <= 10000

- Approach:
  - Method 1: two arrays, one keeping the odd numbers and one keeping the even numbers. O(n), O(n).
  - Method 2: skip the even-number slice; just compute the count of odd numbers first, then place the even numbers directly in the ans slice starting from the count position. O(n), O(1)
  - Method 3: the first two methods both preserve the original relative order of the numbers. **If relative order does not need to be preserved and the original array can be modified**, use two pointers traversing from both ends: the left pointer looks for an even number, the right pointer looks for an odd number, then swap them. O(n), O(1)

```go
func exchange(nums []int) []int {
    odd, even := make([]int, 0), make([]int, 0)
    for _, item := range nums {
        if item & 1 == 1 {  // An odd number ANDed with 1 gives 1, an even number ANDed with 1 gives 0
            odd = append(odd, item)
        } else {
            even = append(even, item)
        }
    }
    odd = append(odd, even...)
    return odd
}

func exchange(nums []int) []int {
    ans := make([]int, len(nums))
    count := 0
    for _, item := range nums {
        if item & 1 == 1 {  // An odd number ANDed with 1 gives 1, an even number ANDed with 1 gives 0
            ans[count] = item
            count++
        }
    }
		// Here oddCount is actually an index
    for _, item := range nums {
        if item & 1 != 1 {
            ans[count] = item
            count++
        }
    }

    return ans
}

func exchange(nums []int) []int {
    l, r := 0, len(nums)-1
    for l < r {
        for l < r && nums[l] & 1 == 1 {
            l++
        }
        for l < r && nums[r] & 1 == 0 {
            r--
        }
        if l < r {  // Also need to check l<r here, because the two for loops above may exit with l=r, in which case no swap is needed.
            nums[l], nums[r] = nums[r], nums[l]
        }
        l++
        r--
    }

    return nums
}
```

### 18. Missing Number in 0～n-1

In an increasingly sorted array of length n-1, all numbers are unique, and every number is in the range 0～n-1. Among the n numbers in the range 0～n-1, exactly one number is not in the array; find that number.

Example 1:

Input: [0,1,3]
Output: 2
Example 2:

Input: [0,1,2,3,4,5,6,7,9]
Output: 8

Constraints:

1 <= array length <= 10000

- Approach: there are three cases for the missing number:
  - 1) Missing in the middle of 0~n-1, e.g. 0,1,3.
  - 2) Missing the rightmost element, e.g. 0,1
  - 3) Missing the leftmost element, e.g. 1,2
  - Method 1: for the first and third cases, traverse once and compare each element with its index; if they are not equal, output item-1. The second case passes the earlier check, and in that case the missing one is the rightmost element, so just output len(nums). O(n), O(1)
  - Method 2: binary search; check whether nums[mid] equals mid. If equal, the left part [0,mid] is continuous starting from 0, so move mid right; otherwise it is not continuous, so move left. When l equals r, one more check is needed: for example, at [7,9], mid=7 == nums[mid] = 7, meaning [0,7] is all ordered, so move mid right; now l = r = 8, and one more loop is needed: mid=8 != nums[mid]=9, so r = mid-1, l > r, and the loop exits; the position pointed to by l is the missing number 8. If the rightmost number is missing, e.g. 0,1, l keeps looping in the first branch, and finally l = len(nums) > r, exiting the loop body. O(logn), O(1)

```go
func missingNumber(nums []int) int {
    for i, item := range nums {
        if item != i {
            return item-1
        }
    }

    return len(nums)
}
func missingNumber(nums []int) int {
    l, r := 0, len(nums)-1
    for l <= r {
        mid := l + (r - l) >> 1
        if nums[mid] == mid {
            l = mid + 1
        } else {
            r = mid - 1
        }
    }
    return l
}
```

### 19. Find a Number in a Sorted Array!

Count how many times a number appears in a sorted array

Example 1:

Input: nums = [5,7,7,8,8,10], target = 8
Output: 2
Example 2:

Input: nums = [5,7,7,8,8,10], target = 6
Output: 0

Note:

0 <= nums.length <= 105
-109 <= nums[i] <= 109
nums is a non-decreasing array
-109 <= target <= 109

- Approach: binary search, find the left and right boundaries

```go
func search(nums []int, target int) int {
    if len(nums) == 0 {
        return 0
    }
    lm, rm := getLeftMin(nums, target), getRightMax(nums, target)

    if rm - lm < 0 {
        return 0
    }
    return rm -lm + 1
}

func getLeftMin(nums []int, target int) int {
    left, right := 0, len(nums)-1
    for left < right {
        mid := left + (right-left)/2
        if nums[mid] >= target {
            right = mid
        } else if nums[mid] < target {
            left = mid+1
        }
    }
    if nums[left] == target {
        return left
    }
    return len(nums)
}

func getRightMax(nums []int, target int) int {
    left, right := 0, len(nums)-1
    for left < right {
        mid := left + (right-left+1) /2
        if nums[mid] > target {
            right = mid-1
        } else if nums[mid] <= target {
            left = mid
        }
    }
    if nums[left] == target {
        return left
    }
    return -1
}
```
