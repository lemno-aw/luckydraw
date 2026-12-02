<template>
  <el-dialog
    title="抽奖结果"
    :visible.sync="visible"
    width="80%"
    :before-close="handleClose"
    class="result-dialog"
  >
    <div class="result-content">
      <div v-for="(item, key) in resultList" :key="key" class="result-item">
        <div class="result-title">
          {{ getCategoryName(key) }}（{{ item.length }}人）
        </div>
        <div class="result-numbers">
          <span
            v-for="(winner, index) in item"
            :key="index"
            class="number-tag"
            @click="deleteItem(key, winner)"
          >
            {{
              typeof winner === 'object' && winner !== null
                ? winner.name
                : winner
            }}
          </span>
        </div>
      </div>
    </div>

    <span slot="footer" class="dialog-footer">
      <el-dropdown
        split-button
        type="primary"
        @click="exportToCSV"
        style="margin-right: 10px;"
      >
        导出抽奖结果
        <el-dropdown-menu slot="dropdown">
          <el-dropdown-item @click.native="exportToExcel">
            导出 Excel
          </el-dropdown-item>
          <el-dropdown-item @click.native="exportToCSV">
            导出 CSV
          </el-dropdown-item>
          <el-dropdown-item @click.native="exportToJSON">
            导出 JSON（备份）
          </el-dropdown-item>
        </el-dropdown-menu>
      </el-dropdown>
      <el-button @click="handleClose">关 闭</el-button>
      <el-button type="danger" @click="clearAll">清空所有</el-button>
    </span>
  </el-dialog>
</template>

<script>
import { getData, resultField, conversionCategoryName } from '@/helper/index';

export default {
  name: 'Result',
  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      resultList: {}
    };
  },
  watch: {
    visible(val) {
      if (val) {
        this.loadResult();
      }
    }
  },
  methods: {
    handleClose() {
      this.$emit('update:visible', false);
    },
    loadResult() {
      const result = getData(resultField);
      if (result) {
        this.resultList = result;
      } else {
        this.resultList = {};
      }
      
    },
    getCategoryName(key) {
      return conversionCategoryName(key);
    },
    deleteItem(category, winner) {
      this.$confirm('确定删除该中奖记录？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => {
          const currentList = this.resultList[category] || [];
          const deleteKey =
            typeof winner === 'object' && winner !== null
              ? winner.key
              : winner;

          this.resultList[category] = currentList.filter(item => {
            const itemKey =
              typeof item === 'object' && item !== null ? item.key : item;
            return itemKey !== deleteKey;
          });

          localStorage.setItem(
            resultField,
            JSON.stringify(this.resultList)
          );
          this.$message.success('删除成功');
          this.loadResult();
        })
        .catch(() => {});
    },
    clearAll() {
      this.$confirm('确定清空所有抽奖结果？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => {
          localStorage.removeItem(resultField);
          this.resultList = {};
          this.$message.success('清空成功');
        })
        .catch(() => {});
    },

    /**
     * 获取格式化的导出数据
     */
    getExportData() {
      const data = [];
      for (const [category, winners] of Object.entries(this.resultList)) {
        winners.forEach((winner, index) => {
          const isObject = typeof winner === 'object' && winner !== null;
          data.push({
            序号: index + 1,
            奖项: this.getCategoryName(category),
            编号: isObject ? winner.key : winner,
            姓名: isObject ? winner.name : '',
            奖项Key: category
          });
        });
      }
      return data;
    },

    /**
     * 导出为 CSV（纯前端，无需额外库）
     */
    exportToCSV() {
      const data = this.getExportData();
      if (data.length === 0) {
        this.$message.warning('暂无抽奖结果可导出');
        return;
      }

      // CSV 表头
      const headers = ['序号', '奖项', '编号', '姓名'];
      const csvContent = [
        headers.join(','),
        ...data.map(row => [row.序号, row.奖项, row.编号, row.姓名].join(','))
      ].join('\n');

      // 添加 BOM 解决中文乱码
      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], {
        type: 'text/csv;charset=utf-8;'
      });
      this.downloadFile(blob, `抽奖结果_${this.getCurrentTime()}.csv`);
      this.$message.success('CSV 导出成功');
    },

    /**
     * 导出为 Excel（需要安装 xlsx 库：npm install xlsx）
     */
    exportToExcel() {
      // 检查是否安装了 xlsx
      if (typeof window.XLSX === 'undefined') {
        this.$confirm(
          '导出 Excel 需要安装 xlsx 库，是否使用 CSV 格式导出？',
          '提示',
          {
            confirmButtonText: '使用 CSV',
            cancelButtonText: '取消',
            type: 'info'
          }
        )
          .then(() => {
            this.exportToCSV();
          })
          .catch(() => {});
        return;
      }

      const data = this.getExportData();
      if (data.length === 0) {
        this.$message.warning('暂无抽奖结果可导出');
        return;
      }

      // 创建工作簿
      const wb = window.XLSX.utils.book_new();
      const ws = window.XLSX.utils.json_to_sheet(data);

      // 设置列宽
      ws['!cols'] = [
        { wch: 8 }, // 序号
        { wch: 15 }, // 奖项
        { wch: 10 }, // 编号
        { wch: 15 }, // 姓名
        { wch: 15 } // 奖项Key
      ];

      window.XLSX.utils.book_append_sheet(wb, ws, '抽奖结果');
      window.XLSX.writeFile(
        wb,
        `抽奖结果_${this.getCurrentTime()}.xlsx`
      );
      this.$message.success('Excel 导出成功');
    },

    /**
     * 导出为 JSON（用于备份）
     */
    exportToJSON() {
      const data = {
        exportTime: new Date().toLocaleString(),
        result: this.resultList
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json'
      });
      this.downloadFile(
        blob,
        `抽奖结果备份_${this.getCurrentTime()}.json`
      );
      this.$message.success('JSON 备份成功');
    },

    /**
     * 下载文件通用方法
     */
    downloadFile(blob, filename) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    },

    /**
     * 获取当前时间字符串
     */
    getCurrentTime() {
      const now = new Date();
      return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
        2,
        '0'
      )}${String(now.getDate()).padStart(2, '0')}_${String(
        now.getHours()
      ).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    }
  }
};
</script>

<style scoped>
.result-content {
  max-height: 60vh;
  overflow-y: auto;
}
.result-item {
  margin-bottom: 20px;
}
.result-title {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 10px;
  color: #333;
  border-left: 4px solid #409eff;
  padding-left: 10px;
}
.result-numbers {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.number-tag {
  display: inline-block;
  padding: 5px 15px;
  background-color: #409eff;
  color: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}
.number-tag:hover {
  background-color: #f56c6c;
  transform: scale(1.1);
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
}
</style>