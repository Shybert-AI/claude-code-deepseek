document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('chartForm');
    const chartContainer = document.getElementById('chartContainer');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const errorMessage = document.getElementById('errorMessage');

    form.addEventListener('submit', function(e) {
        e.preventDefault();

        // 显示加载指示器，隐藏错误信息和之前的图表
        loadingIndicator.style.display = 'block';
        errorMessage.style.display = 'none';
        chartContainer.innerHTML = '';

        // 获取表单数据
        const formData = new FormData(form);
        const requestData = {};
        formData.forEach((value, key) => {
            requestData[key] = value;
        });

        // 发送请求到后端
        fetch('/generate_chart', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestData)
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(err => { throw new Error(err.error || '服务器错误'); });
            }
            return response.json();
        })
        .then(data => {
            loadingIndicator.style.display = 'none';
            if (data.success) {
                // 创建并显示图表图片
                const img = document.createElement('img');
                img.src = data.image_url + '?t=' + new Date().getTime(); // 添加时间戳防止缓存
                img.alt = '销售趋势图';
                img.style.maxWidth = '100%';
                img.style.height = 'auto';
                img.style.border = '1px solid #ddd';
                img.style.borderRadius = '4px';
                chartContainer.appendChild(img);
            } else {
                throw new Error(data.error || '未知错误');
            }
        })
        .catch(error => {
            loadingIndicator.style.display = 'none';
            errorMessage.textContent = '错误: ' + error.message;
            errorMessage.style.display = 'block';
        });
    });

    // 可选：添加一个示例按钮来填充示例数据（如果需要）
    // const exampleBtn = document.createElement('button');
    // exampleBtn.textContent = '填充示例';
    // exampleBtn.type = 'button';
    // exampleBtn.style.marginTop = '10px';
    // exampleBtn.addEventListener('click', function() {
    //     document.getElementById('dateColumn').value = '日期';
    //     document.getElementById('salesColumn').value = '销售额';
    // });
    // form.appendChild(exampleBtn);
});
