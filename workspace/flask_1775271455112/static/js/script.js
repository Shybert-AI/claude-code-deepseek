// static/js/script.js
document.addEventListener('DOMContentLoaded', function() {
    // 获取图表容器和表单
    const chartContainer = document.getElementById('chart-container');
    const dataForm = document.getElementById('data-form');
    const loadingIndicator = document.getElementById('loading');
    const errorMessage = document.getElementById('error-message');
    const successMessage = document.getElementById('success-message');
    
    // 表单提交事件
    if (dataForm) {
        dataForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // 显示加载指示器
            loadingIndicator.style.display = 'block';
            errorMessage.style.display = 'none';
            successMessage.style.display = 'none';
            
            // 收集表单数据
            const formData = new FormData(dataForm);
            
            // 发送AJAX请求
            fetch('/generate_chart', {
                method: 'POST',
                body: formData
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(data => {
                // 隐藏加载指示器
                loadingIndicator.style.display = 'none';
                
                if (data.success) {
                    // 显示成功消息
                    successMessage.textContent = data.message || '图表生成成功！';
                    successMessage.style.display = 'block';
                    
                    // 更新图表图片
                    if (chartContainer) {
                        // 添加时间戳防止缓存
                        const timestamp = new Date().getTime();
                        chartContainer.innerHTML = `
                            <img src="${data.chart_url}?t=${timestamp}" alt="销售数据图表" class="img-fluid">
                            <div class="mt-3">
                                <a href="${data.chart_url}" download="sales_chart.png" class="btn btn-success">
                                    <i class="fas fa-download"></i> 下载图表
                                </a>
                            </div>
                        `;
                    }
                    
                    // 3秒后隐藏成功消息
                    setTimeout(() => {
                        successMessage.style.display = 'none';
                    }, 3000);
                } else {
                    // 显示错误消息
                    errorMessage.textContent = data.message || '生成图表时发生错误';
                    errorMessage.style.display = 'block';
                }
            })
            .catch(error => {
                // 隐藏加载指示器
                loadingIndicator.style.display = 'none';
                
                // 显示错误消息
                errorMessage.textContent = '请求失败: ' + error.message;
                errorMessage.style.display = 'block';
                console.error('Error:', error);
            });
        });
    }
    
    // 初始化日期选择器（如果存在）
    const dateInputs = document.querySelectorAll('input[type="date"]');
    dateInputs.forEach(input => {
        // 设置默认日期范围
        if (!input.value) {
            const today = new Date();
            if (input.id === 'start_date') {
                // 开始日期：30天前
                const startDate = new Date(today);
                startDate.setDate(today.getDate() - 30);
                input.value = startDate.toISOString().split('T')[0];
            } else if (input.id === 'end_date') {
                // 结束日期：今天
                input.value = today.toISOString().split('T')[0];
            }
        }
    });
    
    // 添加数据预览功能
    const previewBtn = document.getElementById('preview-btn');
    if (previewBtn) {
        previewBtn.addEventListener('click', function() {
            loadingIndicator.style.display = 'block';
            errorMessage.style.display = 'none';
            
            fetch('/preview_data')
                .then(response => response.json())
                .then(data => {
                    loadingIndicator.style.display = 'none';
                    
                    if (data.success) {
                        // 显示数据预览
                        showDataPreview(data.preview);
                    } else {
                        errorMessage.textContent = data.message || '预览数据失败';
                        errorMessage.style.display = 'block';
                    }
                })
                .catch(error => {
                    loadingIndicator.style.display = 'none';
                    errorMessage.textContent = '预览请求失败: ' + error.message;
                    errorMessage.style.display = 'block';
                });
        });
    }
    
    // 显示数据预览的函数
    function showDataPreview(previewData) {
        const previewModal = document.createElement('div');
        previewModal.className = 'modal fade';
        previewModal.id = 'previewModal';
        previewModal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">数据预览</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="alert alert-info">
                            <strong>文件路径:</strong> ${previewData.file_path}<br>
                            <strong>数据形状:</strong> ${previewData.shape[0]} 行 × ${previewData.shape[1]} 列<br>
                            <strong>检测到的列名:</strong> ${previewData.columns.join(', ')}
                        </div>
                        <div class="table-responsive">
                            <table class="table table-striped table-bordered">
                                <thead>
                                    <tr>
                                        ${previewData.columns.map(col => `<th>${col}</th>`).join('')}
                                    </tr>
                                </thead>
                                <tbody>
                                    ${previewData.head.map(row => `
                                        <tr>
                                            ${previewData.columns.map(col => `<td>${row[col] || ''}</td>`).join('')}
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                        <p class="text-muted">显示前 ${previewData.head.length} 行数据</p>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">关闭</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(previewModal);
        
        // 初始化并显示模态框
        const modal = new bootstrap.Modal(previewModal);
        modal.show();
        
        // 模态框关闭后移除元素
        previewModal.addEventListener('hidden.bs.modal', function() {
            document.body.removeChild(previewModal);
        });
    }
    
    // 添加图表类型切换效果
    const chartTypeSelect = document.getElementById('chart_type');
    if (chartTypeSelect) {
        chartTypeSelect.addEventListener('change', function() {
            const selectedType = this.value;
            const colorField = document.getElementById('color_field_group');
            const sizeField = document.getElementById('size_field_group');
            
            // 根据图表类型显示/隐藏相关字段
            if (selectedType === 'scatter') {
                if (colorField) colorField.style.display = 'block';
                if (sizeField) sizeField.style.display = 'block';
            } else {
                if (colorField) colorField.style.display = 'none';
                if (sizeField) sizeField.style.display = 'none';
            }
        });
        
        // 触发一次change事件以初始化状态
        chartTypeSelect.d
