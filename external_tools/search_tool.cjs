/**
 * Web Search Tool for Claude Code with DeepSeek
 * 使用 DuckDuckGo API 进行搜索
 */

const https = require('https');

function searchDuckDuckGo(query) {
  return new Promise((resolve) => {
    const encodedQuery = encodeURIComponent(query);
    const url = `https://api.duckduckgo.com/?q=${encodedQuery}&format=json&no_html=1&skip_disambig=1`;
    
    https.get(url, (res) => {
      let data = '';
      
      res.on('data', (chunk) => { data += chunk; });
      
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          
          if (json.AbstractText) {
            resolve({
              success: true,
              text: json.AbstractText,
              source: json.AbstractSource || 'DuckDuckGo',
              url: json.AbstractURL || '',
            });
          } else if (json.RelatedTopics && json.RelatedTopics.length > 0) {
            // 获取相关主题
            const results = json.RelatedTopics.slice(0, 5).map(topic => {
              return `- ${topic.Text}: ${topic.FirstURL}`;
            }).join('\n');
            
            resolve({
              success: true,
              text: `未找到直接答案，相关搜索结果：\n${results}`,
              source: 'DuckDuckGo',
            });
          } else {
            resolve({
              success: false,
              text: '未找到相关结果',
            });
          }
        } catch (e) {
          resolve({
            success: false,
            text: `搜索失败: ${e.message}`,
          });
        }
      });
    }).on('error', (err) => {
      resolve({
        success: false,
        text: `网络错误: ${err.message}`,
      });
    });
  });
}

// 处理请求
async function handleSearch(request) {
  const { action, params } = request;
  
  if (action === 'search') {
    const query = params.query || '';
    if (!query) {
      return { success: false, error: 'No query provided' };
    }
    
    console.error('[WebSearch] Searching for:', query);
    const result = await searchDuckDuckGo(query);
    return result;
  }
  
  return { success: false, error: 'Unknown action' };
}

// 读取 stdin 并处理
process.stdin.setEncoding('utf8');

let buffer = '';

process.stdin.on('data', (chunk) => {
  buffer += chunk;
});

process.stdin.on('end', async () => {
  try {
    const request = JSON.parse(buffer.trim());
    const result = await handleSearch(request);
    console.log(JSON.stringify(result));
  } catch (err) {
    console.log(JSON.stringify({ success: false, error: err.message }));
  }
});