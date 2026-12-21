const grammarEntries:Array<[string,string,string,string,string]>=[
 ['吗 vs 呢 trong câu hỏi','吗 vs 呢 in questions','我很好，你呢？','呢 dùng để hỏi lại cùng câu hỏi hoặc hỏi “còn … thì sao?”, không tạo câu hỏi có-không như 吗.','呢 returns the same question or asks "what about ...?"; unlike 吗, it does not turn a statement into a yes-no question.'],
 ['谁 hỏi về người','谁 for asking who','那位老师是谁？','谁 hỏi về người. Trật tự câu hỏi trong tiếng Trung giữ nguyên như câu kể.','谁 asks about a person. Word order in Chinese wh-questions stays the same as in statements.'],
 ['几 và 多少 hỏi số lượng','几 and 多少 for quantities','今天星期几？','几 thường hỏi số nhỏ hoặc thứ, ngày; 多少 hỏi số lượng nói chung (thường trên mười).','几 typically asks about small numbers, days of the week, or dates; 多少 asks about quantities in general (often above ten).'],
 ['很 nối tính từ vị ngữ','很 with predicative adjectives','今天的菜很好吃。','Tính từ làm vị ngữ thường đi cùng phó từ mức độ như 很, không dùng 是 để nối.','Adjectives acting as predicates normally pair with a degree adverb such as 很 rather than linking with 是.'],
 ['要 với ý định sắp làm','要 for upcoming intentions','我明天要去北京学习。','要 trước động từ diễn đạt dự định hoặc kế hoạch sắp làm; cũng dùng để gọi món hoặc yêu cầu.','要 before a verb expresses a near-future intention or plan, and is also used for ordering or requests.'],
 ['因为…所以… chỉ nhân quả','因为…所以… for cause and effect','因为今天下雨，所以我们不去了。','因为 nêu nguyên nhân, 所以 nêu kết quả. Không ghép nhầm 虽然 với 所以.','因为 states the cause and 所以 states the result. Do not pair 虽然 with 所以.'],
 ['从…到… chỉ khoảng cách và thời gian','从…到… for time and distance spans','我们从早上八点到十点学习。','从…到… nối điểm bắt đầu và kết thúc của thời gian hoặc nơi chốn.','从…到… connects the starting and ending points of a span in time or place.'],
 ['着 chỉ trạng thái đang duy trì','着 for ongoing states','门开着呢，请进吧。','Động từ + 着 diễn tả trạng thái đang tồn tại hoặc duy trì.','Verb + 着 marks a continuous or resulting state that stays in effect.'],
 ['越…越… chỉ mức độ tăng tiến','越…越… for progressive increase','雨越下越大，我们快回家吧。','越 A 越 B diễn đạt sự biến đổi tăng dần theo thời gian hoặc điều kiện.','越 A 越 B expresses how degree or intensity rises progressively over time or condition.'],
 ['不但…而且… bổ sung cùng chiều','不但…而且… for additive progression','他不但会说中文，而且写得很快。','Hai vế thường cùng hướng đánh giá; cùng chủ ngữ thì 不但 đặt sau chủ ngữ.','Both clauses usually share the same direction of evaluation; when the subject is shared, 不但 follows the subject.'],
 ['又…又… hai tính chất song song','又…又… for simultaneous qualities','这家餐厅的菜又便宜又好吃。','Nối hai tính từ hoặc cụm động từ đồng thời tồn tại, không dùng với phủ định.','Connects two coexisting adjectives or verb phrases; it is not used with negated qualities.'],
 ['刚 và 刚才 chỉ việc vừa xảy ra','刚 and 刚才 for recent actions','他刚出去买水果，一会儿就回来。','刚 là phó từ đứng trước động từ; 刚才 là danh từ chỉ thời gian vừa nãy.','刚 is an adverb placed before a verb, while 刚才 is a time noun meaning just a moment ago.'],
 ['只有…才… điều kiện cần','只有…才… for necessary conditions','只有多听多说，口语才会流利。','只有 nêu điều kiện bắt buộc để đạt kết quả; đi cùng 才, khác 只要…就….','只有 states an essential condition and pairs with 才, unlike 只要…就… for sufficient conditions.'],
 ['如果…就… giả định thông thường','如果…就… for conditional assumptions','如果明天不下雨，我们就去爬山。','如果 mở điều kiện giả định trong tương lai hoặc tình huống chưa xảy ra.','如果 introduces a conditional hypothesis for future or unrealized situations.'],
 ['由于…因此… nêu nguyên nhân văn viết','由于…因此… for written causation','由于交通方便，因此来参观的人很多。','由于 mang sắc thái trang trọng hơn 因为, thường đi với 因此 hoặc 所以.','由于 carries a more formal written register than 因为 and commonly pairs with 因此 or 所以.'],
 ['对于 chỉ đối tượng bàn luận','对于 for topical focus','对于这个问题，大家有不同的看法。','对于 + đối tượng nêu phạm vi hoặc thái độ hướng tới; có thể đứng trước hoặc sau chủ ngữ.','对于 + target marks the issue or object being addressed and may appear before or after the subject.'],
 ['尽管…还是… trái kỳ vọng thực tế','尽管…还是… despite expectations','尽管准备很充分，现场还是遇到了小问题。','尽管 nêu tình huống có thật nhưng không ngăn được kết quả ở vế sau.','尽管 acknowledges a real condition that fails to prevent the outcome in the second clause.'],
 ['甚至 nhấn mạnh mức cao hơn','甚至 for extreme examples','他中文很好，甚至能看懂专业报告。','甚至 đưa ví dụ vượt mức bình thường để làm rõ tính chất đang nói.','甚至 introduces a striking or higher-degree example that highlights the point.'],
 ['不仅如此…甚至… mở rộng tăng cấp','不仅如此…甚至… for escalation','方案节省了时间，不仅如此，还降低了错误率。','不仅如此 chuyển ý bổ sung thêm lợi ích hoặc mức độ cao hơn cho câu trước.','不仅如此 adds another benefit or stronger claim building on the preceding clause.'],
 ['反而 chỉ kết quả trái ngược','反而 for contrary outcomes','加了太多限制，效率反而下降了。','反而 đánh dấu kết quả ngược với điều người nói hoặc người nghe dự đoán.','反而 signals an outcome opposite to what the speaker or listener expected.'],
 ['宁可…也… chọn lựa dứt khoát','宁可…也… for decisive preference','我们宁可放慢进度，也要保证产品安全。','宁可 chọn phương án chấp nhận trả giá để giữ điều quan trọng hơn ở vế 也.','宁可 accepts a trade-off in the first clause to protect the priority in the 也 clause.'],
 ['以便 chỉ mục đích hành động','以便 for intended purpose','请把操作步骤写清楚，以便新人快速上手。','以便 + mục đích muốn đạt được; phân biệt rõ với 以免 + điều cần tránh.','以便 precedes a goal to make something easier; distinguish it from 以免, which marks a risk to avoid.'],
 ['由此可见 rút ra nhận định từ chứng cứ','由此可见 for evidence-based conclusions','两次测试结果一致，由此可见该方案确实有效。','由此可见 giới thiệu kết luận được suy ra trực tiếp từ dữ kiện vừa nêu.','由此可见 introduces a conclusion inferred directly from the evidence just presented.'],
 ['换句话说 diễn đạt rõ hơn','换句话说 for restating clearly','项目延期了，换句话说，下周才能开始测试。','换句话说 diễn giải lại cùng một ý bằng cách nói cụ thể hơn cho người nghe.','换句话说 restates the preceding idea in clearer or more concrete terms for the listener.'],
 ['以致 dẫn đến hệ quả ngoài ý muốn','以致 for unintended consequences','信息传达不够清晰，以致多个部门重复工作。','以致 thường nối nguyên nhân với hệ quả bất lợi hoặc ngoài dự kiến.','以致 usually links a cause to an undesirable or unintended outcome.'],
 ['与其说…倒不如说… hiệu chỉnh nhận định','与其说…倒不如说… for reframing claims','与其说这是技术限制，倒不如说是流程设计问题。','Điều chỉnh cách gọi bản chất vấn đề theo hướng chính xác hơn.','Reframes the characterization of a problem in more accurate terms.'],
 ['不仅…更… nhấn mạnh lớp ý sâu','不仅…更… for deeper emphasis','公开数据不仅能接受检验，更能促进后续研究。','不仅…更… chuyển từ mức độ cơ bản sang tác động quan trọng hơn.','不仅…更… progresses from a baseline advantage to a deeper or broader impact.'],
 ['进而 nối bước phát triển tiếp theo','进而 for advancing to the next step','团队先统一标准，进而比较不同城市的实践。','进而 chỉ hành động tiếp nối trên nền tảng của bước trước đã hoàn thành.','进而 connects an initial step to a further step built upon it.'],
 ['退一步说 nhượng bộ để kiểm chứng lập luận','退一步说 for testing an argument by concession','退一步说，即便数据完全准确，这一推论也过于绝对。','退一步说 tạm giả định nhượng bộ cho phía đối lập nhưng chứng minh lập luận vẫn chưa đứng vững.','退一步说 grants a temporary concession only to show that the opposing conclusion still fails.'],
 ['以…为前提 nêu điều kiện tiên quyết','以…为前提 for prerequisites','任何改革都应以充分调研为前提。','以…为前提 chỉ điều kiện nền tảng phải có trước khi triển khai.','以…为前提 specifies a foundational requirement that must precede action.'],
 ['莫过于 chọn mức tiêu biểu nhất','莫过于 for the foremost example','评估公共服务时，最容易忽略的莫过于隐性时间成本。','最…莫过于… nêu ví dụ điển hình nhất của tính chất vừa đề cập.','最…莫过于… singles out the quintessential example of the quality mentioned.'],
 ['无非是 giới hạn phạm vi nguyên nhân','无非是 for narrowing causes','出现分歧的原因，无非是目标排序不同。','无非是 thu gọn nguyên nhân vào vài điểm cốt lõi, tránh mở rộng suy diễn vô căn cứ.','无非是 narrows causes down to a few core factors without overgeneralizing.'],
 ['诚如…所言 dẫn ý rồi giới hạn lại','诚如…所言 for citing with qualification','诚如前文所言，效率提升可观，但公平维度仍待检验。','诚如…所言 thừa nhận phần hợp lý trong nguồn trích dẫn trước khi mở phần bổ sung hoặc phản biện.','诚如…所言 endorses the valid part of a cited statement before adding a qualifier or counterpoint.'],
 ['耐人寻味的是 nêu chi tiết gợi suy nghĩ','耐人寻味的是 for thought-provoking details','耐人寻味的是，参与度最高的小组反而提出了最多修改意见。','Dẫn ra một nghịch lý hoặc chi tiết đáng phân tích sâu hơn về mặt cơ chế.','Highlights a telling irony or detail worth examining in greater depth.'],
 ['相形之下 đối chiếu sau khi đặt cạnh nhau','相形之下 for side-by-side contrast','早期方案注重速度；相形之下，新框架更强调可追溯性。','相形之下 đặt hai đối tượng cạnh nhau để làm nổi bật điểm khác biệt chính.','相形之下 places two approaches side by side to throw key differences into relief.'],
 ['绝非…所能… bác bỏ khái quát quá mức','绝非…所能… for rejecting sweeping claims','复杂社会现象的成因，绝非单一模型所能完整解释。','绝非…所能… phủ định dứt khoát khả năng bao quát của một yếu tố đơn lẻ.','绝非…所能… firmly rejects the claim that any single factor could account for the whole phenomenon.'],
];

const textTitles:Record<string,string>={
 'Đi mua trái cây':'Buying fruit',
 'Gia đình tôi':'My family',
 'Hỏi đường đến bệnh viện':'Asking the way to the hospital',
 'Chuẩn bị chuyến đi':'Preparing for a trip',
 'Gửi bưu kiện':'Sending a parcel',
 'Đổi thói quen buổi tối':'Changing an evening routine',
 'Góc trao đổi sách':'A book-swap corner',
 'Chọn lớp kỹ năng':'Choosing an elective class',
 'Quy định mượn phòng tập':'Gym booking rules',
 'Cách ghi chú hiệu quả':'Effective note-taking',
 'Bản tin về tuyến xe đạp':'Report on dedicated bike lanes',
 'Phỏng vấn về thiết kế biển báo':'Interview on park wayfinding',
 'Báo cáo về đọc sâu':'Report on deep reading',
 'Đối thoại về phương pháp nghiên cứu':'Dialogue on survey wording',
 'Thử nghiệm quy trình hành chính':'Piloting service-counter guidance',
 'Bình luận về đánh giá đồng cấp':'Commentary on open peer review',
 'Phân tích hiệu ứng lan tỏa':'Analyzing policy spillover effects',
 'Tổng hợp về chuẩn mực ngôn ngữ':'Synthesizing views on language standards',
};

const hskExtras:Record<string,string>={
 ...textTitles,
 'Viết câu: {0}':'Write a sentence: {0}',
 'Câu hỏi: {0} Câu đáp phù hợp: {1}':'Question: {0} Matching reply: {1}',
 'Câu cần điền: {0} Đọc thông tin trước và sau chỗ trống để kiểm tra chủ đề và liên kết.':'Missing sentence: {0} Read the information before and after the gap to check the topic and coherence.',
 'Trả lời ngắn: {0}':'Short answer: {0}',
};

for(const [focusVi,focusEn,sentence,noteVi,noteEn] of grammarEntries){
 hskExtras[focusVi]=focusEn;
 hskExtras[noteVi]=noteEn;
 hskExtras[`${sentence} ${noteVi}`]=`${sentence} ${noteEn}`;
}

export const hskEnglishExtras=hskExtras;
