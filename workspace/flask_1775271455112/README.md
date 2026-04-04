import os
import pandas as pd
import matplotlib.pyplot as plt
from flask import Flask, render_template, send_file
import sys

app = Flask(__name__)

def check_chinese_font():
    """检查系统是否支持中文字体"""
    import matplotlib.font_manager as fm
    
    # 检查常见中文字体
    chinese_fonts = ['SimHei', 'Microsoft YaHei', 'STHeiti', 'STKaiti', 'LiHei Pro', 'WenQuanYi Micro Hei']
    
    for font in fm.fontManager.ttflist:
        font_name = font.name
        for ch_font in chinese_fonts:
            if ch_font.lower() in font_name.lower():
                return ch_font
    return None

def generate_chart():
    """生成销售趋势图表"""
    try:
        # 读取数据
        data_path = '../sales_data.xlsx'
        if not os.path.exists(data_path):
            print(f"数据文件不存在: {data_path}")
            return False
            
        df = pd.read_excel(data_path)
        
        # 自动识别列名（中文或英文）
        date_col = None
        sales_col = None
        
        # 可能的列名
        possible_date_cols = ['日期', 'Date', '时间', 'Time', '月份', 'Month']
        possible_sales_cols = ['销售额', 'Sales', '销量', 'Quantity', '收入', 'Revenue']
        
        for col in df.columns:
            col_str = str(col)
            for possible in possible_date_cols:
                if possible.lower() in col_str.lower():
                    date_col = col
                    break
            for possible in possible_sales_cols:
                if possible.lower() in col_str.lower():
                    sales_col = col
                    break
        
        if date_col is None or sales_col is None:
            # 如果没有找到标准列名，使用前两列
            if len(df.columns) >= 2:
                date_col = df.columns[0]
                sales_col = df.columns[1]
            else:
                print("数据列不足")
                return False
        
        # 准备数据
        df[date_col] = pd.to_datetime(df[date_col], errors='coerce')
        df = df.dropna(subset=[date_col, sales_col])
        df = df.sort_values(date_col)
        
        # 检查中文字体
        chinese_font = check_chinese_font()
        
        # 创建图表
        plt.figure(figsize=(12, 6))
        
        if chinese_font:
            # 使用中文字体
            plt.rcParams['font.sans-serif'] = [chinese_font]
            plt.rcParams['axes.unicode_minus'] = False
            
            # 使用中文标签
            plt.plot(df[date_col], df[sales_col], marker='o', linewidth=2, markersize=6)
            plt.title('销售趋势图', fontsize=16, fontweight='bold')
            plt.xlabel('日期', fontsize=12)
            plt.ylabel('销售额', fontsize=12)
        else:
            # 使用英文标签
            plt.plot(df[date_col], df[sales_col], marker='o', linewidth=2, markersize=6)
            plt.title('Sales Trend', fontsize=16, fontweight='bold')
            plt.xlabel('Date', fontsize=12)
            plt.ylabel('Sales', fontsize=12)
        
        # 格式化x轴日期
        plt.gcf().autofmt_xdate()
        
        # 添加网格
        plt.grid(True, alpha=0.3)
        
        # 调整布局
        plt.tight_layout()
        
        # 保存图片
        output_path = './output.png'
        plt.savefig(output_path, dpi=300, bbox_inches='tight')
        plt.close()
        
        print(f"图表已保存到: {output_path}")
        return True
        
    except Exception as e:
        print(f"生成图表时出错: {e}")
        return False

@app.route('/')
def index():
    """主页"""
    chart_generated = generate_chart()
    
    if chart_generated:
        return render_template('index.html', chart_exists=True)
    else:
        return render_template('index.html', chart_exists=False)

@app.route('/chart')
def get_chart():
    """获取图表图片"""
    chart_path = './output.png'
    if os.path.exists(chart_path):
        return send_file(chart_path, mimetype='image/png')
    else:
        return "图表不存在", 404

@app.route('/data')
def get_data():
    """获取数据预览"""
    try:
        data_path = '../sales_data.xlsx'
        if os.path.exists(data_path):
            df = pd.read_excel(data_path)
            return df.head(10).to_html()
        else:
            return "数据文件不存在"
    except Exception as e:
        return f"读取数据时出错: {e}"

if __name__ == '__main__':
    # 创建必要的目录
    os.makedirs('templates', exist_ok=True)
    
    # 创建HTML模板
    html_content = '''
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>销售数据分析</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                margin: 40px;
                background-color: #f5f5f5;
            }
            .container {
                max-width: 1200px;
                margin: 0 auto;
                background-color: white;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            h1 {
                color: #333;
                text-align: center;
                margin-bottom: 30px;
            }
            .chart-container {
                text-align: center;
                margin: 30px 0;
            }
            .chart-container img {
                max-width: 100%;
                height: auto;
                border: 1px solid #ddd;
                border-radius: 5px;
            }
            .buttons {
                text-align: center;
                margin: 20px 0;
            }
            .btn {
                display: inline-block;
                padding: 10px 20px;
                margin: 0 10px;
                background-color: #4CAF50;
                color: white;
                text-decoration: none;
                border-radius: 5px;
                transition: background-color 0.3s;
            }
            .btn:hover {
                background-color: #45a049;
            }
            .data-preview {
                margin-top: 40px;
                overflow-x: auto;
            }
            table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 20px;
            }
            th, td {
                padding: 12px;
                text-align: left;
                border-bottom: 1px solid #ddd;
            }
            th {
                background-color: #f2f2f2;
                font-weight: bold;
            }
            tr:hover {
                background-color: #f5f5f5;
            }
            .error {
                color: #d32f2f;
                text-align: center;
                padding: 20px;
                background-color: #ffebee;
                border-radius: 5px;
                margin: 20px 0;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>销售数据分析</h1>
            
            {% if chart_exists %}
            <div class="chart-container">
                <img src="/chart" alt="销售趋势图" id="chart-image">
            </div>
            
            <div class="buttons">
                <a href="/chart" class="btn" download="sales_chart.png">下载图表</a>
                <a href="/data" class="btn" target="_blank">查看数据</a>
                <button onclick="refreshChart()" class="btn">刷新图表</button>
            </div>
            {% else %}
            <div class="error">
                <p>无法生成图表。请检查数据文件是否存在且格式正确。</p>
                <p>数据文件路径: ../sales_data.xlsx</p>
            </div>
            {% endif %}
            
            <div class="data-preview" id="data-preview">
                <!-- 数据预览将通过JavaScript加载 -->
            </div>
        </div>
        
        <script>
            function refreshChart() {
                const img = document.getElementById('chart-image');
                if (img) {
                    img.src = '/chart?' + new Date().getTime();
                }
                loadDataPreview();
            }
            
            function loadDataPreview() {
                fetch('/data')
                    .then(response => response.text())
                    .then(html => {
                        document.getElementById('data-preview').innerHTML = 
                   
