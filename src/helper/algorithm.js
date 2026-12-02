/**
 * chrome v8 实现
 */
/*
// ECMA 262 - 15.8.2.14
	var rngstate;  // Initialized to a Uint32Array during genesis.
	function MathRandom() {
		var r0 = (MathImul(18030, rngstate[0] & 0xFFFF) + (rngstate[0] >>> 16)) | 0;
		rngstate[0] = r0;
		var r1 = (MathImul(36969, rngstate[1] & 0xFFFF) + (rngstate[1] >>> 16)) | 0;
		rngstate[1] = r1;
		var x = ((r0 << 16) + (r1 & 0xFFFF)) | 0;
		// Division by 0x100000000 through multiplication by reciprocal.
		return (x < 0 ? (x + 0x100000000) : x) * 2.3283064365386962890625e-10;
	} 
*/

/**
 * 生成指定范围的数组
 * @param {number} start 起始数字（包含）
 * @param {number} end 结束数字（包含）
 * @returns {number[]} 数组
 */
export function generateArray(start, end) {
  return Array.from(new Array(end + 1).keys()).slice(start);
}

/**
 * 取范围内随机整数
 * @param {number} minNum 最小值（包含）
 * @param {number} maxNum 最大值（包含）
 * @returns {number} 随机整数
 */
export function randomNum(minNum = 1, maxNum) {
  return parseInt(Math.random() * (maxNum - minNum + 1) + minNum, 10);
}

/**
 * 单次抽奖（返回包含名称的完整对象）
 * @param {array} participants 参与者列表，格式：[{key: 1, name: "汪1"}, {key: 2, name: "汪2"}, ...]
 * @param {array} won 已中奖的ID数组，格式：[1, 2, 3]
 * @param {number} num 本次抽取人数
 * @returns {array} 中奖者对象数组，格式：[{key: 943, name: "汪943"}, {key: 207, name: "汪207"}]
 */
export function luckydrawHandler(participants, won = [], num) {
  // 防御性编程：确保 participants 是数组
  if (!Array.isArray(participants) || participants.length === 0) {
    console.warn('participants 必须是有效数组');
    return [];
  }
  
  // 防御性编程：确保 won 是数组，避免修改原数组
  const wonIds = Array.isArray(won) ? [...won] : [];
  
  // 过滤掉已中奖的人，得到候选池
  const nodraws = participants.filter(item => !wonIds.includes(item.key));
  
  const res = [];
  
  for (let j = 0; j < num; j++) {
    // 如果候选池已空，结束抽奖
    if (nodraws.length === 0) {
      console.warn(`候选人数不足，实际只抽取了 ${res.length} 人`);
      break;
    }
    
    // 生成随机索引 (0 到 nodraws.length-1)
    const randomIndex = randomNum(0, nodraws.length - 1);
    
    // 从候选池中取出中奖者（完整对象）
    const current = nodraws[randomIndex];
    
    // 推入结果数组（包含 key 和 name）
    res.push(current);
    
    // 从候选池中移除，防止重复中奖
    nodraws.splice(randomIndex, 1);
    
    // 将当前中奖ID加入已中奖列表（供下次循环使用）
    wonIds.push(current.key);
  }
  
  return res;
}

// ============================================
// 使用示例（实际使用时请根据你的项目调整）
// ============================================

/**
 * 实际业务调用示例
 */
export function drawPrizeExample() {
  // 1. 从 localStorage 获取参与者名单（你的实际数据来源）
  const listStr = localStorage.getItem('list');
  const participants = listStr ? JSON.parse(listStr) : [];
  
  // 2. 获取已中奖名单（假设存储的是ID数组）
  const resultStr = localStorage.getItem('result');
  const resultObj = resultStr ? JSON.parse(resultStr) : {};
  
  // 合并所有已中奖ID（去重）
  const allWonIds = Object.values(resultObj).flat();
  
  // 3. 抽奖参数设置
  const drawCount = 5; // 抽5个人
  
  // 4. 执行抽奖
  const winners = luckydrawHandler(participants, allWonIds, drawCount);
  
  // 5. 结果示例：
  // winners = [
  //   {key: 943, name: "汪943"},
  //   {key: 207, name: "汪207"},
  //   {key: 649, name: "汪649"}
  // ]
  
  console.log('中奖名单：', winners);
  return winners;
}

/**
 * 保存抽奖结果到 localStorage（供 Result.vue 使用）
 * @param {string} prizeKey 奖项key，如 "firstPrize"
 * @param {array} winners 中奖者对象数组
 */
export function saveDrawResult(prizeKey, winners) {
  const resultStr = localStorage.getItem('result');
  const result = resultStr ? JSON.parse(resultStr) : {};
  
  // 直接存储对象数组，不再是纯数字ID
  result[prizeKey] = winners;
  
  localStorage.setItem('result', JSON.stringify(result));
}