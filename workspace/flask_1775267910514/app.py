import os
import pandas as pd
import matplotlib
import matplotlib.pyplot as plt
from flask import Flask, render_template, send_file
import io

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

def create_chart():
    """创建销售趋势图表"""
    try:
        # 读取Excel文件
        file_path = '../sales_data.xlsx'
        if not os.path.exists(file_path):
            print(f"文件不存在: {file_path}")
            return None
            
        df = pd.read_excel(file_path)
        
        # 自动识别列名（中文或英文）
        date_col = None
        sales_col = None
        
        # 可能的日期列名
        date_candidates = ['日期', 'Date', '时间', 'Time', '月份', 'Month', '年份', 'Year']
        # 可能的销售额列名
        sales_candidates = ['销售额', 'Sales', '销量', 'Quantity', '收入', 'Revenue']
        
        for col in df.columns:
            col_str = str(col)
            if date_col is None:
                for candidate in date_candidates:
                    if candidate.lower() in col_str.lower():
                        date_col = col
                        break
            if sales_col is None:
                for candidate in sales_candidates:
                    if candidate.lower() in col_str.lower():
                        sales_col = col
                        break
        
        # 如果没找到特定列名，使用前两列
        if date_col is None:
            date_col = df.columns[0] if len(df.columns) > 0 else None
        if sales_col is None:
            sales_col = df.columns[1] if len(df.columns) > 1 else None
        
        if date_col is None or sales_col is None:
            print("无法识别数据列")
            return None
        
        # 检查中文字体支持
        use_chinese = check_chinese_font()
        
        # 设置matplotlib配置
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
        
        # 确保数据按日期排序
        df_sorted = df.sort_values(by=date_col)
        
        # 绘制折线图
        plt.plot(df_sorted[date_col], df_sorted[sales_col], marker='o', linewidth=2, markersize=6)
        
        # 设置图表标题和标签
        plt.title(title_text, fontsize=16, fontweight='bold')
        plt.xlabel(xlabel_text, fontsize=12)
        plt.ylabel(ylabel_text, fontsize=12)
        
        # 设置网格
        plt.grid(True, alpha=0.3)
        
        # 自动旋转日期标签
        plt.xticks(rotation=45)
        
        # 调整布局
        plt.tight_layout()
        
        # 保存图表到文件
        output_path = './output.png'
        plt.savefig(output_path, dpi=100, bbox_inches='tight')
        plt.close()
        
        print(f"图表已保存到: {output_path}")
        return output_path
        
    except Exception as e:
        print(f"创建图表时出错: {e}")
        return None

@app.route('/')
def index():
    """首页路由"""
    # 创建图表
    chart_path = create_chart()
    
    # 准备传递给模板的数据
    chart_exists = os.path.exists('./output.png') if chart_path else False
    
    # 读取数据文件信息
    data_info = None
    try:
        file_path = '../sales_data.xlsx'
        if os.path.exists(file_path):
            df = pd.read_excel(file_path)
            data_info = {
                'row_count': len(df),
                'column_count': len(df.columns),
                'columns': list(df.columns),
                'file_exists': True
            }
        else:
            data_info = {'file_exists': False}
    except Exception as e:
        data_info = {'file_exists': False, 'error': str(e)}
    
    return render_template('index.html', 
                          chart_exists=chart_exists,
                          data_info=data_info)

@app.route('/chart')
def get_chart():
    """获取图表图像"""
    try:
        return send_file('./output.png', mimetype='image/png')
    except Exception as e:
        return f"无法加载图表: {e}", 404

if __name__ == '__main__':
    # 确保输出目录存在
    os.makedirs('./', exist_ok=True)
    
    # 运行Flask应用
    app.run(debug=True, port=5000)
