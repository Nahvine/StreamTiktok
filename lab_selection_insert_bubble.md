# Buổi thực hành: Sorting Algorithms

---

## Trước khi bắt đầu — tại sao cần sắp xếp?

Trước khi nói đến bất kỳ thuật toán nào, hãy nghĩ đến tình huống này: thầy đưa cho bạn một xấp 100 bài thi, thứ tự lộn xộn, và bảo bạn tìm bài của sinh viên có mã số 20100045. Bạn sẽ làm gì? Lật từng tờ từ đầu đến cuối — mất cả buổi. Nhưng nếu xấp bài đó đã được sắp xếp theo mã số từ nhỏ đến lớn, bạn có thể lật đến giữa, so sánh, rồi thu hẹp dần — tìm ra trong vài giây.

Đó chính xác là lý do tại sao sắp xếp tồn tại. Dữ liệu được sắp xếp giúp các thao tác phía sau — tìm kiếm, thống kê, xử lý — trở nên nhanh hơn rất nhiều. Trong thực tế, gần như mọi hệ thống phần mềm đều cần sắp xếp ở đâu đó.

Hôm nay chúng ta sẽ học ba thuật toán sắp xếp cơ bản nhất. Cả ba đều có cùng mục tiêu — sắp xếp một mảng số nguyên theo thứ tự tăng dần — nhưng cách tiếp cận hoàn toàn khác nhau. Và sự khác nhau đó dạy cho bạn một bài học quan trọng hơn cả code: có nhiều cách giải quyết một vấn đề, và việc chọn cách nào phụ thuộc vào ngữ cảnh.

---

## Một điều cần nhớ trước khi code

Khi gặp một bài toán, phản xạ đầu tiên của nhiều bạn là mở IDE lên và bắt đầu gõ. Đó là phản xạ sai.

Một software engineer thực thụ làm ngược lại: đọc đề, hiêủ câu hỏi, vẽ ví dụ tay, rồi mới nghĩ đến code. Lý do đơn giản — nếu bạn hiểu sai bài, code bạn viết ra cũng sai, dù có chạy được đi nữa.

Với mỗi bài tập hôm nay, trước khi code, bạn cần trả lời được ba câu hỏi:

**1. Input là gì? Output là gì?** Nghe đơn giản nhưng nhiều bạn bỏ qua bước này.

**2. Ví dụ cụ thể trông như thế nào?** Lấy một mảng nhỏ 5-6 phần tử, chạy tay từng bước.

**3. Các bước cần làm là gì?** Viết ra bằng tiếng Việt trước, rồi mới dịch sang C.

---

## Phần 1 — Selection Sort

### Ý tưởng

Hãy tưởng tượng bạn đang xếp hàng cho một buổi chụp ảnh lớp. Thầy giáo bảo: "Thấp đứng trước, cao đứng sau." Bạn làm thế nào?

Cách đơn giản nhất: nhìn lướt qua cả hàng, tìm ra người thấp nhất, kéo người đó ra đứng vị trí đầu tiên. Xong, bỏ người đó ra khỏi danh sách cần xem xét. Rồi lại nhìn lướt phần còn lại, tìm người thấp nhất tiếp theo, kéo ra đứng vị trí thứ hai. Cứ vậy cho đến khi xong.

Đó là Selection Sort — mỗi lượt, chọn phần tử nhỏ nhất trong phần chưa được sắp xếp, đặt nó vào đúng vị trí. Tên gọi xuất phát từ đây: **selection** — chọn lọc.

### Pseudocode (theo giáo trình)

```
SeletionSort(Arr, n)
  for (i = 0; i < n - 1; i++)
    index_min = i
    for (j = i + 1; j < n; j++)
      if (Arr[j] < Arr[index_min])
        index_min = j
    swap(Arr[i], Arr[index_min])
```

### Đọc pseudocode như một con người

Vòng `for` ngoài với biến `i` đại diện cho vị trí đang cần điền — lần đầu là vị trí 0, lần sau là vị trí 1, cứ vậy cho đến `n-2` (vị trí cuối cùng tự khắc đúng khi tất cả trước nó đã đúng).

`index_min = i` — giả sử vị trí hiện tại đang là nhỏ nhất. Đây là điểm khởi đầu để so sánh.

Vòng `for` trong với biến `j` duyệt qua phần chưa được sắp xếp, tìm xem có ai nhỏ hơn `index_min` không. Nếu có thì cập nhật `index_min`.

Sau khi vòng trong kết thúc, `index_min` trỏ đến phần tử nhỏ nhất trong phần còn lại. Swap nó về vị trí `i`.

Lưu ý quan trọng: chúng ta không swap ngay khi tìm thấy phần tử nhỏ hơn — chúng ta chỉ **ghi nhớ vị trí**, swap một lần duy nhất sau khi tìm xong. Đây là điểm khác biệt so với Bubble Sort mà bạn sẽ thấy ngay sau đây.

### Chạy tay từng bước — mảng `{5, 3, 8, 1, 6}`

Trước khi nhìn vào code, hãy xem thuật toán hoạt động như thế nào trên giấy. Dãy ban đầu:

```
index:  0   1   2   3   4
mảng: [ 5 | 3 | 8 | 1 | 6 ]
```

**Lượt i = 0** — cần tìm phần tử nhỏ nhất trong toàn mảng để đặt vào vị trí 0.

`index_min = 0` (giả sử arr[0] = 5 đang nhỏ nhất).

Duyệt j từ 1 đến 4:
- j=1: arr[1]=3 < arr[index_min]=5 → cập nhật `index_min = 1`
- j=2: arr[2]=8 < arr[index_min]=3? Không.
- j=3: arr[3]=1 < arr[index_min]=3 → cập nhật `index_min = 3`
- j=4: arr[4]=6 < arr[index_min]=1? Không.

Kết quả: `index_min = 3`, tức arr[3]=1 là nhỏ nhất. Swap arr[0] và arr[3]:

```
index:  0   1   2   3   4
mảng: [ 1 | 3 | 8 | 5 | 6 ]
        ✓
```

Vị trí 0 đã xong, không bao giờ động vào nữa.

**Lượt i = 1** — tìm phần tử nhỏ nhất trong `{3, 8, 5, 6}` để đặt vào vị trí 1.

`index_min = 1` (arr[1]=3).

Duyệt j từ 2 đến 4:
- j=2: arr[2]=8 < 3? Không.
- j=3: arr[3]=5 < 3? Không.
- j=4: arr[4]=6 < 3? Không.

`index_min` vẫn là 1 — arr[1]=3 đã đúng chỗ rồi. Swap arr[1] với chính nó — mảng không đổi:

```
index:  0   1   2   3   4
mảng: [ 1 | 3 | 8 | 5 | 6 ]
        ✓   ✓
```

**Lượt i = 2** — tìm phần tử nhỏ nhất trong `{8, 5, 6}` để đặt vào vị trí 2.

`index_min = 2` (arr[2]=8).

Duyệt j từ 3 đến 4:
- j=3: arr[3]=5 < 8 → `index_min = 3`
- j=4: arr[4]=6 < 5? Không.

Swap arr[2] và arr[3]:

```
index:  0   1   2   3   4
mảng: [ 1 | 3 | 5 | 8 | 6 ]
        ✓   ✓   ✓
```

**Lượt i = 3** — tìm phần tử nhỏ nhất trong `{8, 6}` để đặt vào vị trí 3.

`index_min = 3` (arr[3]=8).

Duyệt j = 4:
- j=4: arr[4]=6 < 8 → `index_min = 4`

Swap arr[3] và arr[4]:

```
index:  0   1   2   3   4
mảng: [ 1 | 3 | 5 | 6 | 8 ]
        ✓   ✓   ✓   ✓   ✓
```

Xong. Vòng ngoài chỉ chạy đến `i < n-1` tức i=3, vì khi 4 phần tử đầu đúng rồi thì phần tử cuối cùng tự khắc đúng — không cần lượt thứ năm.

**Nhận xét quan trọng:** Để ý lượt i=1, arr[1]=3 đã đúng chỗ nhưng thuật toán vẫn duyệt hết ba phần tử còn lại mới chắc chắn điều đó. Selection Sort không có cách nào "biết trước" — nó phải kiểm tra hết. Đây chính là lý do worst case và best case đều là O(n²).

### Code C

```c
#include <stdio.h>

void swap(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

void selectionSort(int arr[], int n) {
    int i, j, index_min;

    for (i = 0; i < n - 1; i++) {
        index_min = i;

        for (j = i + 1; j < n; j++) {
            if (arr[j] < arr[index_min]) {
                index_min = j;
            }
        }

        swap(&arr[i], &arr[index_min]);
    }
}

void printArray(int arr[], int n) {
    for (int i = 0; i < n; i++) {
        printf("%d ", arr[i]);
    }
    printf("\n");
}

int main() {
    int arr[] = {7, 0, 4, 1, 3, 9, 6, 5, 8};
    int n = sizeof(arr) / sizeof(arr[0]);

    printf("Truoc khi sap xep: ");
    printArray(arr, n);

    selectionSort(arr, n);

    printf("Sau khi sap xep:   ");
    printArray(arr, n);

    return 0;
}
```

### Độ phức tạp và nhận xét thực tế

Selection Sort luôn chạy O(n²) — dù mảng đã gần sắp xếp hay hoàn toàn ngược. Vì sao? Vì nó **luôn duyệt hết phần còn lại** để tìm minimum, không có cách nào dừng sớm.

Điểm mạnh duy nhất: số lần swap tối đa là n-1. Nếu bạn đang làm việc với dữ liệu mà thao tác swap rất tốn kém (ví dụ ghi vào đĩa cứng), Selection Sort có thể là lựa chọn hợp lý. Ngoài trường hợp đó ra, trong thực tế ít dùng.

Một điểm trừ nữa: Selection Sort **không stable** — nghĩa là hai phần tử bằng nhau có thể bị đổi thứ tự so với ban đầu. Điều này quan trọng khi bạn sort đối tượng phức tạp hơn số nguyên (ví dụ sort sinh viên theo điểm mà vẫn muốn giữ thứ tự nhập liệu ban đầu với những người điểm bằng nhau).

---

### Bài tập 1 — Selection Sort

**Đề bài:** Viết chương trình C nhận vào một mảng n số nguyên từ bàn phím, sắp xếp tăng dần bằng Selection Sort, in ra mảng trước và sau khi sắp xếp.

**Bước 1 — Phân tích trước khi code**

Trả lời các câu hỏi sau trên giấy trước khi mở IDE:

- Input là gì? Output là gì?
- Mảng `{5, 2, 8, 1, 9}` sau khi chạy Selection Sort sẽ trông như thế nào sau mỗi lượt `i`? Hãy vẽ tay.
- Cần bao nhiêu hàm? Mỗi hàm làm gì?

**Bước 2 — Liệt kê các bước cần làm**

Trước khi gõ code, viết ra bằng tiếng Việt:

1. Khai báo mảng, nhập n và các phần tử từ bàn phím.
2. In mảng trước khi sắp xếp.
3. Thực hiện Selection Sort.
4. In mảng sau khi sắp xếp.

**Bước 3 — Code và kiểm tra**

Sau khi code xong, test với ít nhất ba trường hợp:
- Mảng bình thường: `{5, 2, 8, 1, 9}`
- Mảng đã sắp xếp rồi: `{1, 2, 3, 4, 5}` — kết quả có đúng không? Bao nhiêu lần swap xảy ra?
- Mảng ngược hoàn toàn: `{5, 4, 3, 2, 1}` — điều gì xảy ra?

**Câu hỏi suy ngẫm:** Nếu `i = 2` và sau khi vòng trong kết thúc, `index_min` vẫn bằng `2`, chuyện gì xảy ra khi gọi `swap(&arr[2], &arr[2])`? Có vấn đề gì không?

---

## Phần 2 — Bubble Sort

### Ý tưởng

Bạn có bao giờ nhìn bong bóng khí nổi lên trong ly nước không? Bong bóng nhỏ thì chìm xuống, bong bóng lớn thì nổi lên trên. Bubble Sort hoạt động theo đúng nguyên lý đó.

Thay vì đi tìm phần tử nhỏ nhất rồi kéo về đầu như Selection Sort, Bubble Sort đi từ trái sang phải, liên tục so sánh hai phần tử kề nhau. Nếu phần tử bên trái lớn hơn phần tử bên phải — sai thứ tự — thì đổi chỗ ngay lập tức. Sau một lượt đi qua, phần tử lớn nhất sẽ "nổi bọt" về cuối mảng.

Làm nhiều lượt như vậy, sau mỗi lượt thêm một phần tử lớn nhất được đẩy về đúng vị trí ở cuối. Giống như bong bóng cứ nổi dần lên mặt nước.

### Pseudocode cơ bản (theo giáo trình)

```
bubbleSort(Arr, n)
  for (int i = n - 1; i > 0; i--)
    for (int j = 0; j < i; j++)
      if (Arr[j] > Arr[j + 1])
        swap(Arr[j], Arr[j + 1])
```

### Bubble Sort cải tiến (theo giáo trình)

```
bubbleSort(Arr, n)
  for (int i = 0; i < n - 1; i++)
    swapped = false
    for (int j = 0; j < n - i - 1; j++)
      if (a[j] > a[j + 1])
        swap(a[j], a[j + 1])
        swapped = true
    if (!swapped)
      break
```

### Tại sao cần cải tiến?

Đây là ví dụ điển hình về tư duy "đừng làm việc thừa". Giả sử bạn có mảng `{1, 2, 3, 5, 4}` — chỉ hai phần tử cuối bị đảo. Thuật toán cơ bản vẫn sẽ chạy đủ n-1 lượt dù từ lượt thứ hai trở đi không còn gì để đổi nữa.

Cải tiến rất đơn giản: thêm một biến `swapped`. Nếu đi qua một lượt mà không có lần swap nào — mảng đã xong, thoát ngay. Với dữ liệu gần được sắp xếp, cải tiến này tiết kiệm rất nhiều thời gian.

Đây là mindset của một developer giỏi: **không chỉ làm cho đúng, mà còn làm cho không lãng phí.**

### Chạy tay từng bước — mảng `{5, 3, 8, 1, 6}`

Cùng dãy với Selection Sort để dễ so sánh. Dãy ban đầu:

```
index:  0   1   2   3   4
mảng: [ 5 | 3 | 8 | 1 | 6 ]
```

**Lượt i = 0** — duyệt từ j=0 đến j=3 (tức n-i-1 = 5-0-1 = 3), đẩy phần tử lớn nhất về cuối.

- j=0: arr[0]=5 > arr[1]=3 → swap → `[3, 5, 8, 1, 6]`, swapped=true
- j=1: arr[1]=5 > arr[2]=8? Không.
- j=2: arr[2]=8 > arr[3]=1 → swap → `[3, 5, 1, 8, 6]`, swapped=true
- j=3: arr[3]=8 > arr[4]=6 → swap → `[3, 5, 1, 6, 8]`, swapped=true

Kết quả sau lượt 0: phần tử lớn nhất (8) đã "nổi" về đúng vị trí cuối.

```
index:  0   1   2   3   4
mảng: [ 3 | 5 | 1 | 6 | 8 ]
                        ✓
```

**Lượt i = 1** — duyệt từ j=0 đến j=2 (n-i-1 = 3), không cần đụng vào arr[4] nữa.

- j=0: arr[0]=3 > arr[1]=5? Không.
- j=1: arr[1]=5 > arr[2]=1 → swap → `[3, 1, 5, 6, 8]`, swapped=true
- j=2: arr[2]=5 > arr[3]=6? Không.

```
index:  0   1   2   3   4
mảng: [ 3 | 1 | 5 | 6 | 8 ]
                    ✓   ✓
```

**Lượt i = 2** — duyệt từ j=0 đến j=1.

- j=0: arr[0]=3 > arr[1]=1 → swap → `[1, 3, 5, 6, 8]`, swapped=true
- j=1: arr[1]=3 > arr[2]=5? Không.

```
index:  0   1   2   3   4
mảng: [ 1 | 3 | 5 | 6 | 8 ]
                ✓   ✓   ✓
```

**Lượt i = 3** — duyệt j=0 đến j=0.

- j=0: arr[0]=1 > arr[1]=3? Không. swapped vẫn false.

swapped = false → break. Kết thúc sớm, không cần lượt i=4.

```
index:  0   1   2   3   4
mảng: [ 1 | 3 | 5 | 6 | 8 ]
        ✓   ✓   ✓   ✓   ✓
```

**Nhận xét quan trọng:** So với Selection Sort, Bubble Sort thực hiện nhiều swap hơn nhiều — lượt đầu tiên đã swap 3 lần, trong khi Selection Sort chỉ swap đúng 1 lần mỗi lượt. Nhưng bù lại, nhờ cờ `swapped`, khi mảng đã gần xong nó thoát sớm. Hai thuật toán có trade-off khác nhau, không cái nào hoàn toàn tốt hơn trong mọi tình huống.

### Code C

```c
#include <stdio.h>

void swap(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

void bubbleSort(int arr[], int n) {
    int i, j;
    int swapped;

    for (i = 0; i < n - 1; i++) {
        swapped = 0;

        for (j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                swap(&arr[j], &arr[j + 1]);
                swapped = 1;
            }
        }

        if (!swapped) break;
    }
}

void printArray(int arr[], int n) {
    for (int i = 0; i < n; i++) {
        printf("%d ", arr[i]);
    }
    printf("\n");
}

int main() {
    int arr[] = {6, 5, 3, 1, 8, 7, 2, 4};
    int n = sizeof(arr) / sizeof(arr[0]);

    printf("Truoc khi sap xep: ");
    printArray(arr, n);

    bubbleSort(arr, n);

    printf("Sau khi sap xep:   ");
    printArray(arr, n);

    return 0;
}
```

### Độ phức tạp và nhận xét thực tế

Trường hợp xấu nhất vẫn là O(n²). Nhưng với phiên bản cải tiến, trường hợp tốt nhất — mảng đã sắp xếp — là O(n), vì chỉ cần một lượt đi qua để nhận ra không có gì để đổi.

Bubble Sort **stable** — hai phần tử bằng nhau không bị đổi thứ tự, vì điều kiện swap chỉ kích hoạt khi `arr[j] > arr[j+1]`, không phải `>=`.

Trong thực tế, Bubble Sort ít được dùng vì Selection Sort còn ít swap hơn, Insertion Sort thì nhanh hơn với dữ liệu gần sắp xếp. Nhưng code của nó đơn giản và dễ đọc, nên thường xuất hiện trong bài giảng và phỏng vấn để kiểm tra hiểu biết cơ bản.

---

### Bài tập 2 — Bubble Sort

**Đề bài:** Viết chương trình C sắp xếp mảng bằng Bubble Sort phiên bản cải tiến. Thêm một biến đếm để đếm tổng số lần swap thực sự xảy ra và in ra cuối chương trình.

**Bước 1 — Phân tích trước khi code**

- Mảng `{1, 2, 3, 4, 5}` — đã sắp xếp rồi — cần bao nhiêu lần swap? Bao nhiêu lần so sánh?
- Mảng `{5, 4, 3, 2, 1}` — ngược hoàn toàn — cần bao nhiêu lần swap? Chạy tay lượt đầu tiên để kiểm chứng.
- Tại sao vòng trong dừng ở `n - i - 1` mà không phải `n - 1`?

**Bước 2 — Liệt kê các bước cần làm**

1. Khai báo biến đếm swap, khởi tạo bằng 0.
2. Mỗi khi gọi `swap()`, tăng biến đếm lên 1.
3. In tổng số lần swap sau khi sắp xếp xong.

**Bước 3 — Code và kiểm tra**

Test với ba mảng: gần sắp xếp, ngẫu nhiên, ngược hoàn toàn. So sánh số lần swap giữa ba trường hợp.

**Câu hỏi mở rộng:** Hãy thử bỏ phần cải tiến `swapped` đi — chỉ dùng hai vòng for lồng nhau đơn giản. Với mảng đã sắp xếp `{1, 2, 3, 4, 5}`, số lần so sánh thay đổi như thế nào so với phiên bản cải tiến?

---

## Phần 3 — Insertion Sort

### Ý tưởng

Bạn có chơi bài không? Khi chia bài, bạn nhận từng lá một và cầm trên tay. Sau khi nhận lá đầu tiên, không có gì để sắp xếp. Nhận lá thứ hai, bạn so sánh nó với lá đầu tiên và đặt vào đúng vị trí. Nhận lá thứ ba, bạn tìm chỗ đúng cho nó trong hai lá đã có sẵn trên tay.

Bạn không bao giờ lấy lại tất cả bài rồi sắp xếp lại từ đầu sau mỗi lá nhận — bạn **chèn từng lá vào đúng vị trí** trong phần đã được sắp xếp. Đó là Insertion Sort.

Đây cũng là lý do Insertion Sort rất phù hợp với **dữ liệu đến từng phần** — ví dụ bạn đang nhận điểm thi từ các phòng thi về, nhận đến đâu sắp xếp đến đó, không cần chờ có đủ tất cả rồi mới xử lý.

### Pseudocode (theo giáo trình)

```
InsertionSort(Arr, n)
  for (i = 1; i < n; i++)
    tmp = Arr[i]
    j = i - 1
    while (j >= 0 && Arr[j] > tmp)
      Arr[j + 1] = Arr[j]
      j--
    Arr[j + 1] = tmp
```

### Đọc pseudocode như một con người

Biến `i` bắt đầu từ 1, không phải 0 — vì phần tử đầu tiên mặc định đã "được sắp xếp" rồi, không cần xét.

`tmp = Arr[i]` — lấy phần tử cần chèn ra, cầm trong tay. Bước này quan trọng vì phần tử tại vị trí `i` có thể bị ghi đè trong quá trình dịch chuyển.

Vòng `while` dịch chuyển các phần tử lớn hơn `tmp` sang phải một vị trí — như đang mở chỗ trống để chèn lá bài vào. Điều kiện dừng: hoặc đã đến đầu mảng (`j < 0`), hoặc tìm thấy phần tử không lớn hơn `tmp` — nghĩa là đã tìm được vị trí đúng.

`Arr[j + 1] = tmp` — đặt phần tử vào chỗ trống vừa tạo ra.

Lưu ý: Insertion Sort **dịch chuyển** phần tử (`Arr[j+1] = Arr[j]`), không swap. Đây là lý do số lần ghi bộ nhớ của nó khác với hai thuật toán trước.

### Chạy tay từng bước — mảng `{5, 3, 8, 1, 6}`

Cùng dãy để so sánh trực tiếp với hai thuật toán trước. Dãy ban đầu:

```
index:  0   1   2   3   4
mảng: [ 5 | 3 | 8 | 1 | 6 ]
```

Phần bên trái `|` là vùng đã sắp xếp, bên phải là chưa xét.

**Lượt i = 1** — lấy arr[1]=3 ra, cầm trong tay: `tmp = 3`. Phần đã sắp xếp: `[5]`.

j = 0: arr[0]=5 > tmp=3 → dịch arr[0] sang phải: `[_, 5, 8, 1, 6]` (dấu `_` là ô trống tạm).

j = -1: điều kiện `j >= 0` sai, dừng while.

Đặt tmp vào arr[j+1] = arr[0]:

```
index:  0   1   2   3   4
mảng: [ 3 | 5 | 8 | 1 | 6 ]
       [đã sắp xếp]
```

**Lượt i = 2** — lấy arr[2]=8 ra: `tmp = 8`. Phần đã sắp xếp: `[3, 5]`.

j = 1: arr[1]=5 > tmp=8? Không → dừng while ngay.

Đặt tmp vào arr[j+1] = arr[2] — tức là 8 giữ nguyên vị trí, không dịch chuyển gì:

```
index:  0   1   2   3   4
mảng: [ 3 | 5 | 8 | 1 | 6 ]
       [đã sắp xếp  ]
```

**Lượt i = 3** — lấy arr[3]=1 ra: `tmp = 1`. Phần đã sắp xếp: `[3, 5, 8]`. Đây là lượt nặng nhất.

j = 2: arr[2]=8 > 1 → dịch: `[3, 5, _, 8, 6]`

j = 1: arr[1]=5 > 1 → dịch: `[3, _, 5, 8, 6]`

j = 0: arr[0]=3 > 1 → dịch: `[_, 3, 5, 8, 6]`

j = -1: dừng while.

Đặt tmp vào arr[0]:

```
index:  0   1   2   3   4
mảng: [ 1 | 3 | 5 | 8 | 6 ]
       [đã sắp xếp      ]
```

Ba phần tử bị dịch chuyển — Insertion Sort "làm việc nhiều nhất" khi phần tử cần chèn nhỏ hơn toàn bộ phần đã sắp xếp.

**Lượt i = 4** — lấy arr[4]=6 ra: `tmp = 6`. Phần đã sắp xếp: `[1, 3, 5, 8]`.

j = 3: arr[3]=8 > 6 → dịch: `[1, 3, 5, _, 8]`

j = 2: arr[2]=5 > 6? Không → dừng.

Đặt tmp vào arr[3]:

```
index:  0   1   2   3   4
mảng: [ 1 | 3 | 5 | 6 | 8 ]
        ✓   ✓   ✓   ✓   ✓
```

**Nhận xét quan trọng:** So sánh cả ba thuật toán trên cùng dãy `{5, 3, 8, 1, 6}`:

Selection Sort thực hiện đúng 4 lần swap (mỗi lượt i đúng 1 lần), bất kể dãy trông như thế nào.

Bubble Sort thực hiện nhiều swap hơn (lượt đầu đã 3 lần), nhưng thoát sớm khi mảng gần xong.

Insertion Sort không swap mà dịch chuyển — lượt i=3 phải dịch 3 phần tử vì 1 cần về đầu mảng, lượt i=2 không dịch gì vì 8 đã đúng chỗ. Nó "làm ít" với những phần tử đã gần đúng vị trí, "làm nhiều" với những phần tử cần về xa.

### Code C

```c
#include <stdio.h>

void insertionSort(int arr[], int n) {
    int i, j, tmp;

    for (i = 1; i < n; i++) {
        tmp = arr[i];
        j = i - 1;

        while (j >= 0 && arr[j] > tmp) {
            arr[j + 1] = arr[j];
            j--;
        }

        arr[j + 1] = tmp;
    }
}

void printArray(int arr[], int n) {
    for (int i = 0; i < n; i++) {
        printf("%d ", arr[i]);
    }
    printf("\n");
}

int main() {
    int arr[] = {6, 5, 3, 1, 8, 7, 2, 4};
    int n = sizeof(arr) / sizeof(arr[0]);

    printf("Truoc khi sap xep: ");
    printArray(arr, n);

    insertionSort(arr, n);

    printf("Sau khi sap xep:   ");
    printArray(arr, n);

    return 0;
}
```

### Độ phức tạp và nhận xét thực tế

Trường hợp xấu nhất: O(n²) — khi mảng ngược hoàn toàn, mỗi phần tử mới phải dịch qua toàn bộ phần đã sắp xếp.

Trường hợp tốt nhất: O(n) — khi mảng đã sắp xếp rồi, vòng `while` không chạy lần nào, chỉ cần n-1 phép so sánh.

Insertion Sort **stable**, và trong thực tế nó thường **nhanh hơn Selection Sort và Bubble Sort** với dữ liệu nhỏ hoặc gần sắp xếp. Đây là lý do một số thư viện chuẩn dùng Insertion Sort cho mảng nhỏ, kể cả khi thuật toán chính là QuickSort hay MergeSort — khi mảng con nhỏ đến một ngưỡng nhất định, chuyển sang Insertion Sort cho tiết kiệm hơn.

---

### Bài tập 3 — Insertion Sort

**Đề bài:** Viết chương trình C sắp xếp mảng bằng Insertion Sort. Sau mỗi lượt `i` (mỗi lần chèn xong), in ra trạng thái hiện tại của mảng để quan sát quá trình sắp xếp.

**Bước 1 — Phân tích trước khi code**

Mảng `{6, 5, 3, 1, 8}` — chạy tay từng bước:

- `i = 1`: `tmp = 5`, so sánh với 6, dịch 6 sang phải, chèn 5 vào. Mảng trông như thế nào?
- `i = 2`: `tmp = 3`, so sánh với 6, rồi với 5. Bao nhiêu lần dịch chuyển?
- `i = 3`: `tmp = 1`. Chuyện gì xảy ra?
- `i = 4`: `tmp = 8`. Vòng `while` có chạy không? Tại sao?

**Bước 2 — Liệt kê các bước cần làm**

1. Trong vòng `for` ngoài, sau khi chèn xong (`arr[j+1] = tmp`), thêm lời gọi `printArray` để in trạng thái mảng.
2. In tiêu đề rõ ràng: `"Sau buoc i = X: "` trước mỗi lần in.

**Bước 3 — Code và kiểm tra**

Chạy với mảng `{6, 5, 3, 1, 8}` và đối chiếu output với kết quả chạy tay ở bước phân tích.

**Câu hỏi suy ngẫm:** Sau lượt `i = k`, có bao nhiêu phần tử đã được sắp xếp đúng vị trí? Phần tử nào được đảm bảo đúng chỗ, phần tử nào chưa chắc?

---

## So sánh ba thuật toán

| | Selection Sort | Bubble Sort | Insertion Sort |
|---|---|---|---|
| Ý tưởng | Chọn min, đặt vào đầu | Đổi chỗ cặp kề sai thứ tự | Chèn vào vị trí đúng |
| Worst case | O(n²) | O(n²) | O(n²) |
| Best case | O(n²) | O(n) với cải tiến | O(n) |
| Stable | Không | Có | Có |
| Số lần swap | Tối đa n-1 | Nhiều nhất | Không swap, chỉ dịch chuyển |
| Phù hợp khi | Swap tốn kém | Dữ liệu gần sắp xếp | Dữ liệu gần sắp xếp, dữ liệu đến từng phần |

Cả ba đều O(n²) worst case — trong thực tế với dữ liệu lớn, người ta dùng QuickSort (O(n log n) trung bình) hoặc MergeSort (O(n log n) mọi trường hợp). Nhưng hiểu rõ ba thuật toán này là nền tảng bắt buộc trước khi đến những thứ phức tạp hơn.

---

## Câu hỏi ôn tập cuối buổi

1. Cho mảng `{3, 3, 3, 3}` — ba thuật toán cần bao nhiêu lần swap? Tại sao?

2. Bạn đang xây dựng hệ thống nhận điểm thi từ nhiều phòng gửi về theo thời gian thực, cần hiển thị danh sách điểm sắp xếp liên tục. Bạn chọn thuật toán nào và tại sao?

3. Trong Selection Sort, tại sao vòng ngoài chạy đến `n-2` (tức `i < n-1`) mà không phải `n-1`?

4. Đoạn code sau đây là thuật toán gì? Nó có điểm gì khác so với thuật toán trong giáo trình không?

```c
void sortArr(int A[], int n) {
    for (int i = 0; i < n - 1; i++)
        for (int j = i + 1; j < n; j++)
            if (A[i] > A[j])
                swap(A[i], A[j]);
}
```

*(Gợi ý: so sánh với Selection Sort — điểm giống và khác là gì? Cái nào hiệu quả hơn về số lần swap?)*
