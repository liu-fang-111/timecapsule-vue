<template>
  <div class="time-capsule">
    <header class="header">
      <p class="title">时光胶囊</p>
      <p class="tagline">记录不只是文字，更是当时的感受</p>
    </header>

    <main class="main">
      <aside class="sidebar" :class="{ 'collapsed': isCollapsed }">
        <div class="sidebar-header">
          <h3 v-if="!isCollapsed">{{ isLoggedIn ? '欢迎您！' : '您好！' }}</h3>
          <button class="toggle-btn" @click="toggleSidebar">
            {{ isCollapsed ? '→' : '←' }}
          </button>
        </div>

        <div class="sidebar-content" v-if="!isCollapsed">
          <template v-if="!isLoggedIn">
            <router-link to="/login" class="sidebar-item" :class="{'active':$route.path ==='/login'}">登录账号</router-link>
            <router-link to="/register" class="sidebar-item" :class="{'active':$route.path === '/register'}">注册账号</router-link>
          </template>

          <template v-else>
            <router-link to="/create" class="sidebar-item active" :class="{'active':$route.path === '/create'}">开始记录</router-link>
            <router-link to="/catalog" class="sidebar-item" :class="{'active':$route.path === '/catalog'}">心情日历</router-link>                
            <router-link to="/detail" class="sidebar-item" :class="{'active':$route.path === '/detail'}">日记详情</router-link>
            <router-link to="/stats" class="sidebar-item" :class="{'active':$route.path === '/stats'}">心情统计局</router-link>
            <a href="#" class="sidebar-item" @click="handleLogout">退出登录</a>
          </template>
        </div>
      </aside>

      <section class="main-content">
        <div class="diary-content">
          <div class="diary-header">
            <div class="date-info">
              <span class="current-date">{{ currentDate }}</span>
            </div>
            <div class="weather-section">
              <div class="weather-icon" @click="showWeatherPanel = !showWeatherPanel">
                <img :src="getWeatherIcon(selectedWeather)" :alt="selectedWeather" width="50" height="50">
              </div>
              <div v-if="showWeatherPanel" class="weather-panel">
                <div class="weather-grid">
                  <div v-for="weather in weatherIcons" :key="weather" class="weather-option" @click="selectWeather(weather)">
                    <img :src="getWeatherIcon(weather)" :alt="weather" width="24" height="24">
                  </div>
                </div>
              </div>
            </div>

          </div>

          <div class="editor-container">
            <!-- 心情图标 - 固定在编辑器顶部中间 -->
            <div class="mood-fixed-container" @click="showMoodPanel = !showMoodPanel">
              <img :src="getMoodIcon(selectedMood)" :alt="selectedMood" width="60" height="60">
            </div>
                    <!-- 心情选择面板 -->
            <div v-if="showMoodPanel" class="mood-panel-fixed">
              <div class="mood-grid-fixed">
                <div v-for="mood in moodIcons.filter(m => m !== 21)" :key="mood" class="mood-option-fixed" @click="selectMood(mood)">
                  <img :src="getMoodIcon(mood)" :alt="mood" width="40" height="40">
                </div>
              </div>
            </div>
            
            <div 
              ref="editor" 
              contenteditable="true" 
              class="text-editor"
              @focus="onEditorFocus"
              @blur="onEditorBlur"
              @input="onEditorInput"
              @paste="handlePaste"
            >
              <!-- 提示文字 -->
              <div class="placeholder-text" v-if="!hasContent">今天有什么新鲜事吗？</div>
            </div>
            
            <div class="toolbar">
              <div class="tool-group">
                <button class="tool-btn" :class="{ 'active': isBold }" @click="applyFormat('bold')" title="加粗"><strong>B</strong></button>
                <input type="color" class="color-picker" v-model="currentColor" @change="applyColor" title="文字颜色">
              </div>

              <div class="tool-group">
                <button class="tool-btn" @click="insertCurrentTime" title="插入当前时间">
                  <img src="../../assets/tools-icons/time.png" alt="" style="width: 30px; height: 30px; vertical-align: middle;">
                </button>
                <button class="tool-btn" @click="getLocation" title="获取位置">
                  <img src="../../assets/tools-icons/location.png" alt="" style="width: 30px; height: 30px; vertical-align: middle;">
                </button>
                <button class="tool-btn" @click="triggerImageUpload" title="上传图片">
                  <img src="../../assets/tools-icons/picture.png" alt="" style="width: 30px; height: 30px; vertical-align: middle;">
                </button>
              </div>
            </div>
          </div>

          <div class="attachment-area">
            <div v-if="location" class="location-info">📍 {{ location }}</div>
            
            <!-- 图片预览区域 -->
            <div v-if="editorImages.length" class="image-preview-area">
              <div v-for="(image, index) in editorImages" :key="index" class="image-preview-item">
                <img :src="image.url" :alt="`图片${index + 1}`" class="preview-image">
                <button class="image-remove-btn" @click="removeEditorImage(index)">×</button>
              </div>
            </div>
          </div>

          <div class="save-section">
            <button class="save-btn" @click="saveDiary">保存日记</button>
          </div>
        </div>
      </section>

      <!-- 录音控制面板 -->
      <div v-if="showRecordingPanel" class="recording-panel">
        <div class="recording-status">
          <div class="recording-indicator"></div>
          <span class="recording-time-display">{{ recordingTimeDisplay }}</span>
        </div>
        <div class="recording-buttons">
          <button class="record-btn stop" @click="stopRecording">⏹️ 停止</button>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
export default {
  data() {
    return {
      isCollapsed: false,
      isLoggedIn: false,
      showWeatherPanel: false,
      showMoodPanel: false,
      selectedWeather: 1,
      selectedMood: 1,
      content: '',
      hasContent: false,
      currentColor: '#000000',
      isBold: false,
      location: null,
      editorImages: [],
      
      weatherIcons: Array.from({length: 19}, (_, i) => i + 1),
      moodIcons: Array.from({length: 45}, (_, i) => i + 1).filter(m => m !== 21)
    }
  },
  
  computed: {
    currentDate() {
      const now = new Date();
      return now.toLocaleDateString('zh-CN', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    }
  },
  
  methods: {
    toggleSidebar() { this.isCollapsed = !this.isCollapsed; },
    
    checkLoginStatus() {
      this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    },
    
    handleLogout() {
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('currentUser');
      localStorage.removeItem('loginTime');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      this.isLoggedIn = false;
      this.$router.push('/first');
    },
    
    getWeatherIcon(id) {
      return `/src/assets/weather-icons/${id}.png`;
    },
    
    getMoodIcon(id) {
      return `/src/assets/images/${id}.png`;
    },
    
    selectWeather(weather) {
      this.selectedWeather = weather;
      this.showWeatherPanel = false;
    },
    
    selectMood(mood) {
      this.selectedMood = mood;
      this.showMoodPanel = false;
    },
    
    onEditorFocus() {
      const editor = this.$refs.editor;
      // 移除提示文字
      const placeholder = editor.querySelector('.placeholder-text');
      if (placeholder) {
        placeholder.remove();
      }
      this.hasContent = true;
    },
    
    onEditorBlur() {
      const editor = this.$refs.editor;
      const content = editor.innerHTML.trim();
      
      if (content === '' || content === '<br>') {
        // 重新添加提示文字
        editor.innerHTML = '<div class="placeholder-text">今天有什么新鲜事吗？</div>';
        this.hasContent = false;
        this.content = '';
      } else {
        this.content = editor.innerHTML;
        this.hasContent = true;
      }
    },
    
    onEditorInput() {
      const editor = this.$refs.editor;
      const content = editor.innerHTML.trim();
      
      if (content === '' || content === '<br>') {
        this.hasContent = false;
      } else {
        this.hasContent = true;
        this.content = editor.innerHTML;
      }
      this.updateFormatButtons();
    },
    
    updateFormatButtons() {
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const parentElement = range.commonAncestorContainer.parentElement;
        this.isBold = parentElement.closest('strong, b') !== null;
      }
    },
    
    applyFormat(format) {
      document.execCommand(format, false, null);
      this.$refs.editor.focus();
      this.updateFormatButtons();
    },
    
    applyColor() {
      document.execCommand('foreColor', false, this.currentColor);
      this.$refs.editor.focus();
    },
    
    // 插入当前时间（独立显示，不与其他内容混合）
    insertCurrentTime() {
      const now = new Date();
      const timeString = now.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
      
      const editor = this.$refs.editor;
      const timeElement = document.createElement('div');
      timeElement.textContent = timeString;
      timeElement.style.backgroundColor = '#78a8fc';
      timeElement.style.color = 'white';
      timeElement.style.padding = '4px 12px';
      timeElement.style.borderRadius = '15px';
      timeElement.style.display = 'inline-block';
      timeElement.style.margin = '10px 0';
      timeElement.style.marginRight = '10px';
      timeElement.style.fontSize = '0.9em';
      timeElement.contentEditable = 'false';
      
      // 插入到编辑器开头，确保时间始终在最前面
      if (editor.firstChild) {
        editor.insertBefore(timeElement, editor.firstChild);
        // 添加一个换行，让后续内容在下一行
        const br = document.createElement('br');
        editor.insertBefore(br, timeElement.nextSibling);
        // 创建一个空的span元素作为光标位置
        const cursorSpan = document.createElement('span');
        cursorSpan.innerHTML = '\u200B'; // 零宽空格
        editor.insertBefore(cursorSpan, br.nextSibling);
        // 设置光标位置
        const range = document.createRange();
        const selection = window.getSelection();
        range.setStart(cursorSpan, 0);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        editor.appendChild(timeElement);
        // 添加一个换行，让后续内容在下一行
        const br = document.createElement('br');
        editor.appendChild(br);
        // 创建一个空的span元素作为光标位置
        const cursorSpan = document.createElement('span');
        cursorSpan.innerHTML = '\u200B'; // 零宽空格
        editor.appendChild(cursorSpan);
        // 设置光标位置
        const range = document.createRange();
        const selection = window.getSelection();
        range.setStart(cursorSpan, 0);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      
      editor.focus();
      this.content = editor.innerHTML;
      this.hasContent = true;
    },
    
    async getLocation() {
      if (navigator.geolocation) {
        try {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 15000,
              maximumAge: 300000
            });
          });
          
          const { latitude, longitude } = position.coords;
          console.log('获取到经纬度:', latitude, longitude);
          
          // 使用高德地图地理编码服务获取精准地址
          try {
            // 高德地图 Web 服务 API 密钥（需要替换为真实的密钥）
            const key = '您的高德地图 API 密钥';
            const url = `https://restapi.amap.com/v3/geocode/regeo?key=${key}&location=${longitude},${latitude}&extensions=base&batch=false&roadlevel=0`;
            
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.status === '1' && data.regeocode) {
              const addressComponent = data.regeocode.addressComponent;
              // 构建详细地址
              this.location = `${addressComponent.province}${addressComponent.city}${addressComponent.district}${addressComponent.township}${addressComponent.street}${addressComponent.streetNumber}`;
            } else {
              // 如果地理编码失败，使用经纬度
              this.location = `经纬度: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
            }
          } catch (geoError) {
            console.error('地理编码失败:', geoError);
            // 如果地理编码失败，使用经纬度
            this.location = `经纬度: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          }
          
          // 插入位置信息 - 在时间之后插入
          const editor = this.$refs.editor;
          const locationElement = document.createElement('div');
          locationElement.textContent = `📍 ${this.location}`;
          locationElement.style.marginTop = '10px';
          locationElement.style.marginBottom = '10px';
          locationElement.style.fontStyle = 'italic';
          locationElement.style.color = '#666';
          locationElement.style.fontSize = '0.9em';
          
          // 查找时间元素，如果存在则在其后插入位置信息
          const timeElement = editor.querySelector('div[style*="background-color: rgb(120, 168, 252)"]');
          if (timeElement) {
            editor.insertBefore(locationElement, timeElement.nextSibling);
          } else {
            editor.appendChild(locationElement);
          }
          
          this.content = editor.innerHTML;
          this.hasContent = true;
        } catch (error) {
          console.error('获取位置失败:', error);
          this.location = '无法获取位置';
        }
      } else {
        this.location = '浏览器不支持地理位置';
      }
    },
    
    triggerImageUpload() {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.multiple = true;
      input.onchange = this.handleImageUpload;
      input.click();
    },
    
    handleImageUpload(event) {
      const files = Array.from(event.target.files);
      
      files.forEach(file => {
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const imageData = {
              file: file,
              url: e.target.result,
              name: file.name
            };
            
            // 添加到编辑器图片数组
            this.editorImages.push(imageData);
            
            // 插入图片到编辑器开头（确保图片总是在第一行水平排列）
            this.insertImageToEditor(imageData.url);
          };
          reader.readAsDataURL(file);
        }
      });
    },
    
    insertImageToEditor(url) {
      const editor = this.$refs.editor;
      
      // 创建图片容器
      const imgContainer = document.createElement('div');
      imgContainer.className = 'editor-image-container';
      imgContainer.style.display = 'inline-block';
      imgContainer.style.margin = '5px';
      imgContainer.style.verticalAlign = 'top';
      
      // 创建图片
      const imgElement = document.createElement('img');
      imgElement.src = url;
      imgElement.style.width = '150px';
      imgElement.style.height = '150px';
      imgElement.style.objectFit = 'cover';
      imgElement.style.borderRadius = '8px';
      imgElement.style.border = '2px solid rgba(255, 255, 255, 0.3)';
      
      imgContainer.appendChild(imgElement);
      
      // 插入到编辑器开头，确保图片水平排列
      if (editor.firstChild) {
        editor.insertBefore(imgContainer, editor.firstChild);
      } else {
        editor.appendChild(imgContainer);
      }
      
      this.content = editor.innerHTML;
      this.hasContent = true;
    },
    
    removeEditorImage(index) {
      // 从数组中移除
      this.editorImages.splice(index, 1);
      
      // 从编辑器中移除对应的图片
      const editor = this.$refs.editor;
      const images = editor.querySelectorAll('.editor-image-container');
      if (images[index]) {
        images[index].remove();
      }
      
      this.content = editor.innerHTML;
    },
    
    async startRecording() {
      if (this.isRecording) return;
      
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.mediaRecorder = new MediaRecorder(stream);
        this.audioChunks = [];
        this.recordingStartTime = Date.now();
        this.recordingTime = 0;
        
        this.mediaRecorder.ondataavailable = (event) => {
          this.audioChunks.push(event.data);
        };
        
        this.mediaRecorder.onstop = () => {
          const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
          const audioUrl = URL.createObjectURL(audioBlob);
          
          // 添加到录音数组
          this.recordings.push({
            blob: audioBlob,
            url: audioUrl,
            duration: this.recordingTime
          });
          
          // 将录音插入到编辑器中
          this.insertRecordingToEditor(audioUrl, this.recordingTime);
          
          stream.getTracks().forEach(track => track.stop());
          this.showRecordingPanel = false;
          clearInterval(this.recordingTimer);
        };
        
        this.mediaRecorder.start();
        this.isRecording = true;
        this.showRecordingPanel = true;
        
        // 开始计时
        this.recordingTimer = setInterval(() => {
          this.recordingTime = Math.floor((Date.now() - this.recordingStartTime) / 1000);
        }, 1000);
        
      } catch (err) {
        console.error('无法开始录音:', err);
        alert('无法开始录音，请检查麦克风权限');
      }
    },
    
    stopRecording() {
      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.stop();
        this.isRecording = false;
      }
    },
    
    // 将录音插入到编辑器中
    insertRecordingToEditor(url, duration) {
      const editor = this.$refs.editor;
      
      // 创建录音容器
      const recordingContainer = document.createElement('div');
      recordingContainer.style.display = 'inline-block';
      recordingContainer.style.margin = '10px';
      recordingContainer.style.padding = '10px';
      recordingContainer.style.backgroundColor = 'rgba(120, 168, 252, 0.2)';
      recordingContainer.style.borderRadius = '8px';
      recordingContainer.style.verticalAlign = 'top';
      
      // 创建标题
      const title = document.createElement('div');
      title.textContent = `🎤 录音 (${duration}秒)`;
      title.style.marginBottom = '5px';
      title.style.fontWeight = 'bold';
      title.style.color = 'white';
      
      // 创建音频元素
      const audioElement = document.createElement('audio');
      audioElement.src = url;
      audioElement.controls = true;
      audioElement.style.width = '200px';
      
      recordingContainer.appendChild(title);
      recordingContainer.appendChild(audioElement);
      
      // 插入到编辑器中
      if (editor.lastChild) {
        editor.appendChild(document.createElement('br')); // 添加换行
        editor.appendChild(recordingContainer);
      } else {
        editor.appendChild(recordingContainer);
      }
      
      this.content = editor.innerHTML;
    },
    
    playRecording(index) {
      const audioElement = this.$refs[`audio-${index}`];
      if (audioElement && audioElement.length > 0) {
        audioElement[0].play();
      }
    },
    
    removeRecording(index) {
      // 从URL撤销对象
      URL.revokeObjectURL(this.recordings[index].url);
      this.recordings.splice(index, 1);
      
      // 从编辑器中移除对应的录音元素
      const editor = this.$refs.editor;
      const recordings = editor.querySelectorAll('audio');
      if (recordings[index]) {
        const container = recordings[index].parentElement;
        if (container) {
          container.remove();
        }
      }
      
      this.content = editor.innerHTML;
    },
    
    handlePaste(event) {
      // 处理粘贴事件
      event.preventDefault();
      const text = event.clipboardData.getData('text/plain');
      document.execCommand('insertText', false, text);
      this.hasContent = true;
    },
    
    saveDiary() {
      if (!this.hasContent) {
        alert('请先输入日记内容！');
        return;
      }
      
      const diaryData = {
        date: new Date().toISOString(),
        weather: this.selectedWeather,
        mood: this.selectedMood,
        content: this.content,
        location: this.location,
        images: this.editorImages.map(img => img.url),
        createdAt: new Date().toISOString()
      };
      
      let diaries = JSON.parse(localStorage.getItem('diaries') || '[]');
      diaries.push(diaryData);
      localStorage.setItem('diaries', JSON.stringify(diaries));
      
      alert('日记已保存！');
      this.resetForm();
    },
    
    resetForm() {
      const editor = this.$refs.editor;
      editor.innerHTML = '<div class="placeholder-text">今天有什么新鲜事吗？</div>';
      this.content = '';
      this.hasContent = false;
      this.location = null;
      this.editorImages = [];
    }
  },
  
  mounted() {
    this.checkLoginStatus();
    
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.weather-section')) {
        this.showWeatherPanel = false;
      }
      if (!event.target.closest('.mood-fixed-container') && !event.target.closest('.mood-panel-fixed')) {
        this.showMoodPanel = false;
      }
    });
  },
  
  beforeUnmount() {
  }
}
</script>

<style scoped>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    font-size: 16px;
}

.time-capsule {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    background: linear-gradient(180deg, #4485fc 0%, #fffedf 100%) !important;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    text-align: center;
    padding: 10px;
}

.header {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    margin-top: 0.1vh;
}

.title {
    font-size: 1.5rem;
    font-weight: bold;
    background: linear-gradient(45deg, #fff, #e6f7ff);
    
    -webkit-text-fill-color: transparent;
    margin-bottom: 0.2rem;
}

.tagline {
    font-size: 1rem;
    color: rgba(255, 255, 255, 0.9);
    font-style: italic;
}

.main {
    flex: 1;
    display: flex;
    min-height: 0;
    margin: 10px;
    gap: 10px;
}

.sidebar {
    width: 300px;
    min-width: 300px;
    background: rgba(230, 230, 230, 0.2);
    border-radius: 12px;
    backdrop-filter: blur(10px);
    display: flex;
    flex-direction: column;
    transition: all 0.3s ease;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
    overflow: hidden;
}

.sidebar.collapsed {
    width: 60px;
    min-width: 60px;
}

.sidebar-header {
    padding: 15px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.05);
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 60px;
}

.sidebar-header h3 {
    margin: 0;
    font-size: 1rem;
    color: #ffffff;
    white-space: nowrap;
}

.toggle-btn {
    background-color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    color: #000000;
    width: 20px;
    height: 20px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
}

.toggle-btn:focus {
    outline: none;
}

.sidebar-content {
    flex: 1;
    padding: 10px;
    overflow-y: auto;
    overflow-x: hidden;
}

.sidebar-item {
    display: block;
    padding: 12px 15px;
    margin-bottom: 8px;
    border-radius: 8px;
    color: #ffffff;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(255, 255, 255, 0.5);
    transition: all 0.2s;
    white-space: nowrap;
    cursor: pointer;
    text-decoration-thickness: 1px;
}

.sidebar-item:hover {
    color: #1a68e0;
    text-decoration-color: #1a68e0;
    transform: translateX(2px);
}

.sidebar-item.active {
    background: rgba(165, 188, 243, 0.2);
    color: #1a68e0;
    text-decoration: underline;
    text-decoration-color: #1a68e0;
    font-weight: 500;
}

.main-content {
    flex: 1;
    min-width: 0;
    margin-right: 100px;
    background: rgba(230, 230, 230, 0.2);
    border-radius: 12px;
    backdrop-filter: blur(10px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
    position: relative;
}

.diary-content {
    padding: 20px;
    height: 100%;
    display: flex;
    flex-direction: column;
    width: 100%;
}

.diary-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding: 5px 5px;
    position: sticky;
    top: 0;
    background: inherit;
    z-index: 10;
}

.date-info {
    font-size: 1.2rem;
    color: white;
    font-weight: 500;
    text-align: left;
    border-bottom: 2px solid rgba(255, 255, 255, 0.5);
}

.weather-section {
    position: relative;
    border-bottom: 2px solid rgba(255, 255, 255, 0.5);
}

.weather-icon {
    cursor: pointer;
    padding: 5px;
    border-radius: 30%;
    transition: background-color 0.2s;
}

.weather-icon:hover {
    background-color: rgba(255, 255, 255, 0.2);
}

.weather-panel {
    position: absolute;
    margin-top: 25px;
    top: 40px;
    right: 0;
    background: rgba(255, 255, 255, 0.95);
    border-radius: 10px;
    padding: 10px;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
    z-index: 100;
    width: 300px;
}

.weather-grid {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
}

.weather-option {
    padding: 5px;
    border-radius: 5px;
    cursor: pointer;
    transition: background-color 0.2s;
    display: flex;
    justify-content: center;
    align-items: center;
}

.weather-option:hover {
    background-color: rgba(120, 168, 252, 0.3);
}

/* 固定心情图标 */
.mood-fixed-container {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 1000;
    cursor: pointer;
    padding: 5px;
    border-radius: 50%;
    transition: all 0.3s;
    background: rgba(255, 255, 255, 0.9);
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
}

.mood-fixed-container:hover {
    transform: translateX(-50%) scale(1.1);
    background: rgba(255, 255, 255, 1);
}

/* 心情选择面板 */
.mood-panel-fixed {
    position: absolute;
    top: 120px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 1000;
    width: 600px;
    max-width: 90%;
    max-height: 300px;
    overflow-y: auto;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    border-radius: 15px;
    padding: 20px;
    
}

.mood-grid-fixed {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 12px;
}

.mood-option-fixed {
    padding: 8px;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    justify-content: center;
    align-items: center;
    background: rgba(255, 255, 255, 0.5);
}

.mood-option-fixed:hover {
    background: rgba(120, 168, 252, 0.3);
    transform: scale(1.1);
}

.editor-container {
    flex: 1;
    margin-top: 20px;
    margin-bottom: 15px;
    position: relative;
    display: flex;
    flex-direction: column;
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 10px;
    overflow: hidden;
}

.text-editor {
    flex: 1;
    width: 100%;
    padding: 80px 20px 20px;
    border: none;
    
    color: #333;
    font-size: 1rem;
    outline: none;
    overflow-y: auto;
    text-align: left;
    line-height: 1.6;
    resize: none;
}



.text-editor * {
    text-align: left;
}

.placeholder-text {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: rgba(255, 255, 255, 0.6);
    font-size: 1.2rem;
    pointer-events: none;
    text-align: center;
}

.toolbar {
    display: flex;
    justify-content: space-between;
    padding: 10px 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.1);
}

.tool-group {
    display: flex;
    gap: 10px;
}

.tool-btn {
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.3);
    color: white;
    padding: 8px 12px;
    border-radius: 5px;
    cursor: pointer;
    transition: all 0.2s;
    font-size: 1rem;
}

.tool-btn:hover {
    background: rgba(120, 168, 252, 0.3);
    border-color: #78a8fc;
}

.tool-btn.active {
    background: #78a8fc;
    border-color: #78a8fc;
}

.tool-btn.recording {
    background: #ff6b6b;
    border-color: #ff6b6b;
}

.color-picker {
    width: 50px;
    height: 50px;
    border: none;
    background: none;
    cursor: pointer;
    padding: 0;
}

.attachment-area {
    margin: 15px 0;
}

.location-info {
    color: white;
    margin-bottom: 10px;
    padding: 8px 12px;
    background: rgba(120, 168, 252, 0.2);
    border-radius: 5px;
    display: inline-block;
}

.image-preview-area {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 15px;
}

.image-preview-item {
    position: relative;
    width: 150px;
    height: 150px;
    border-radius: 8px;
    overflow: hidden;
    border: 2px solid rgba(255, 255, 255, 0.3);
}

.preview-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.image-remove-btn {
    position: absolute;
    top: 5px;
    right: 5px;
    width: 25px;
    height: 25px;
    border-radius: 50%;
    background: #ff6b6b;
    color: white;
    border: none;
    cursor: pointer;
    font-size: 14px;
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 10;
}



.save-section {
    margin-top: auto;
    text-align: center;
    padding-top: 15px;
    border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.save-btn {
    background: linear-gradient(135deg, #97abfa, #d1abf8);
    color: white;
    border: none;
    padding: 12px 30px;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
}

.save-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
}

.save-btn:focus {
    outline: none;
    box-shadow: 0 0 8px rgba(230, 235, 244, 0.6);
}



/* 编辑器图片样式 - 水平排列 */
.editor-image-container {
    display: inline-block;
    margin: 5px;
    vertical-align: top;
}

.editor-image-container img {  
    width: 150px;
    height: 150px;
    object-fit: cover;
    border-radius: 8px;
    border: 2px solid rgba(255, 255, 255, 0.3);
}

/* 滚动条样式 */
.text-editor::-webkit-scrollbar {
    width: 8px;
}

.text-editor::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.1);
    border-radius: 4px;
}

.text-editor::-webkit-scrollbar-thumb {
    background: rgba(120, 168, 252, 0.5);
    border-radius: 4px;
}

.text-editor::-webkit-scrollbar-thumb:hover {
    background: rgba(120, 168, 252, 0.7);
}
</style>