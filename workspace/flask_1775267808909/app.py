import os
import pandas as pd
import matplotlib
import matplotlib.pyplot as plt
from flask import Flask, render_template, send_file
import sys

app = Flask(__name__)

def check_chinese_font():
    """检查系统是否支持中文字体"""
    font_list = matplotlib.font_manager.findSystemFonts(fontpaths=None, fontext='ttf')
    chinese_fonts = ['SimHei', 'Microsoft YaHei', 'SimSun', 'KaiTi', 'FangSong']
    
    for font_path in font_list:
        font_name = matplotlib.font_manager.FontProperties(fname=font_path).get_name()
        for ch_font in chinese_fonts:
            if ch_font.lower() in font_name.lower():
                return True
    return False

def generate_chart():
    """生成销售趋势图表"""
    try:
        # 读取Excel文件
        data_path = '../sales_data.xlsx'
        if not os.path.exists(data_path):
            print(f"数据文件不存在: {data_path}")
            return False
            
        df = pd.read_excel(data_path)
        
        # 自动识别列名（中文或英文）
        date_col = None
        sales_col = None
        
        # 可能的日期列名
        date_keywords = ['日期', 'date', '时间', 'time', '月份', 'month', '年', 'year']
        # 可能的销售额列名
        sales_keywords = ['销售额', '销售', 'sales', '收入', 'revenue', '金额', 'amount']
        
        for col in df.columns:
            col_str = str(col).lower()
            if date_col is None:
                for keyword in date_keywords:
                    if keyword.lower() in col_str:
                        date_col = col
                        break
            if sales_col is None:
                for keyword in sales_keywords:
                    if keyword.lower() in col_str:
                        sales_col = col
                        break
        
        # 如果没找到，使用前两列
        if date_col is None and len(df.columns) >= 1:
            date_col = df.columns[0]
        if sales_col is None and len(df.columns) >= 2:
            sales_col = df.columns[1]
        
        if date_col is None or sales_col is None:
            print("无法识别日期和销售额列")
            return False
        
        # 准备数据
        df = df.sort_values(by=date_col)
        dates = df[date_col]
        sales = df[sales_col]
        
        # 设置中文字体
        use_chinese = check_chinese_font()
        
        if use_chinese:
            plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'SimSun']
            plt.rcParams['axes.unicode_minus'] = False
            title_text = '销售趋势图'
            xlabel_text = '日期'
            ylabel_text = '销售额'
        else:
            title_text = 'Sales Trend'
            xlabel_text = 'Date'
            ylabel_text = 'Sales'
        
        # 创建图表
        plt.figure(figsize=(12, 6))
        plt.plot(dates, sales, marker='o', linewidth=2, markersize=6)
        plt.title(title_text, fontsize=16, fontweight='bold')
        plt.xlabel(xlabel_text, fontsize=12)
        plt.ylabel(ylabel_text, fontsize=12)
        plt.grid(True, alpha=0.3)
        plt.xticks(rotation=45)
        plt.tight_layout()
        
        # 保存图表
        output_path = './output.png'
        plt.savefig(output_path, dpi=100, bbox_inches='tight')
        plt.close()
        
        print(f"图表已保存到: {output_path}")
        return True
        
    except Exception as e:
        print(f"生成图表时出错: {e}")
        return False

@app.route('/')
def index():
    """首页路由"""
    # 生成图表
    chart_generated = generate_chart()
    
    # 获取数据文件信息
    data_info = {}
    try:
        data_path = '../sales_data.xlsx'
        if os.path.exists(data_path):
            df = pd.read_excel(data_path, nrows=5)  # 只读取前5行用于预览
            data_info = {
                'exists': True,
                'columns': list(df.columns),
                'preview': df.head().to_dict('records'),
                'shape': df.shape
            }
        else:
            data_info['exists'] = False
    except Exception as e:
        data_info['error'] = str(e)
        data_info['exists'] = False
    
    # 检查图表是否存在
    chart_exists = os.path.exists('./output.png')
    
    return render_template('index.html', 
                         chart_generated=chart_generated,
                         chart_exists=chart_exists,
                         data_info=data_info)

@app.route('/chart')
def get_chart():
    """获取图表图片"""
    chart_path = './output.png'
    if os.path.exists(chart_path):
        return send_file(chart_path, mimetype='image/png')
    else:
        return "图表不存在", 404

if __name__ == '__main__':
    # 确保输出目录存在
    if not os.path.exists('.'):
        os.makedirs('.')
    
    # 确保模板目录存在
    if not os.path.exists('templates'):
        os.makedirs('templates')
    
    app.run(debug=True, port=5000)
