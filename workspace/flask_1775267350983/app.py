import os
import pandas as pd
import matplotlib.pyplot as plt
from flask import Flask, render_template, send_file
import matplotlib
import sys

app = Flask(__name__)

def check_chinese_font():
    """检查系统中是否存在中文字体"""
    font_list = matplotlib.font_manager.findSystemFonts(fontpaths=None, fontext='ttf')
    chinese_fonts = ['SimHei', 'Microsoft YaHei', 'SimSun', 'KaiTi', 'FangSong']
    
    for font_path in font_list:
        font_name = matplotlib.font_manager.FontProperties(fname=font_path).get_name()
        for ch_font in chinese_fonts:
            if ch_font.lower() in font_name.lower():
                return True, ch_font
    return False, None

def generate_chart():
    """生成销售趋势图表"""
    try:
        # 读取Excel文件
        file_path = '../sales_data.xlsx'
        if not os.path.exists(file_path):
            print(f"数据文件不存在: {file_path}")
            return False
            
        df = pd.read_excel(file_path)
        
        # 自动识别列名（中文或英文）
        date_col = None
        sales_col = None
        
        # 可能的日期列名
        date_keywords = ['date', '日期', '时间', 'time', 'month', '月份', 'day', '天']
        # 可能的销售额列名
        sales_keywords = ['sales', '销售额', '收入', 'revenue', 'amount', '金额']
        
        for col in df.columns:
            col_lower = str(col).lower()
            if date_col is None:
                for keyword in date_keywords:
                    if keyword in col_lower:
                        date_col = col
                        break
            if sales_col is None:
                for keyword in sales_keywords:
                    if keyword in col_lower:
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
        
        # 检查中文字体
        has_chinese_font, font_name = check_chinese_font()
        
        # 设置matplotlib
        if has_chinese_font:
            plt.rcParams['font.sans-serif'] = [font_name]
            plt.rcParams['axes.unicode_minus'] = False
            title = '销售趋势图'
            xlabel = '日期'
            ylabel = '销售额'
        else:
            title = 'Sales Trend'
            xlabel = 'Date'
            ylabel = 'Sales'
        
        # 创建图表
        plt.figure(figsize=(12, 6))
        
        # 确保数据按日期排序
        df_sorted = df.sort_values(by=date_col)
        
        # 绘制折线图
        plt.plot(df_sorted[date_col], df_sorted[sales_col], marker='o', linewidth=2)
        
        plt.title(title, fontsize=16, fontweight='bold')
        plt.xlabel(xlabel, fontsize=12)
        plt.ylabel(ylabel, fontsize=12)
        plt.grid(True, alpha=0.3)
        plt.xticks(rotation=45)
        plt.tight_layout()
        
        # 保存图表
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
    """主页路由"""
    # 生成图表
    chart_generated = generate_chart()
    
    # 获取数据信息
    data_info = {}
    try:
        df = pd.read_excel('../sales_data.xlsx')
        data_info = {
            'columns': list(df.columns),
            'row_count': len(df),
            'chart_generated': chart_generated
        }
    except Exception as e:
        data_info['error'] = str(e)
        data_info['chart_generated'] = False
    
    return render_template('index.html', data_info=data_info)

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
    
    app.run(debug=True, port=5000)
