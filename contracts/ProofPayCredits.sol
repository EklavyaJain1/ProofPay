// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
/// @notice Synthetic nonredeemable credits for local/testnet demonstrations only.
contract ProofPayCredits {
    address public immutable issuer;
    mapping(address => uint256) public balanceOf;
    struct Policy { uint256 totalLimit; uint256 perPayment; uint256 spent; uint256 expires; bool paused; }
    mapping(address => Policy) public policies;
    mapping(address => mapping(address => bool)) public allowedProviders;
    mapping(address => mapping(bytes32 => bool)) public usedQuotes;
    event Paid(address indexed buyer,address indexed provider,bytes32 indexed quoteId,uint256 amount);
    constructor(){require(block.chainid==31337||block.chainid==84532||block.chainid==11155111,"Test networks only");issuer=msg.sender;}
    function mint(address account,uint256 amount) external {require(msg.sender==issuer,"Issuer only");balanceOf[account]+=amount;}
    function setPolicy(uint256 total,uint256 perPayment,uint256 expires) external {require(total>=policies[msg.sender].spent&&perPayment>0&&expires>block.timestamp,"Invalid policy");policies[msg.sender]=Policy(total,perPayment,policies[msg.sender].spent,expires,false);}
    function setProvider(address provider,bool allowed) external {require(provider!=address(0),"Invalid provider");allowedProviders[msg.sender][provider]=allowed;}
    function pause(bool paused) external {policies[msg.sender].paused=paused;}
    // Only the buyer wallet can submit payment. Its transaction signature is approval.
    function pay(bytes32 quoteId,address provider,uint256 amount,uint256 deadline) external {
        Policy storage policy=policies[msg.sender];
        require(!policy.paused,"Agent paused");
        require(block.timestamp<=policy.expires&&block.timestamp<=deadline,"Expired");
        require(allowedProviders[msg.sender][provider],"Provider not approved");
        require(quoteId!=bytes32(0)&&!usedQuotes[msg.sender][quoteId],"Quote already used");
        require(amount>0&&amount<=policy.perPayment,"Per-payment limit");
        require(policy.spent+amount<=policy.totalLimit,"Total limit");
        require(balanceOf[msg.sender]>=amount,"Insufficient credits");
        usedQuotes[msg.sender][quoteId]=true;
        policy.spent+=amount;
        balanceOf[msg.sender]-=amount;
        balanceOf[provider]+=amount;
        emit Paid(msg.sender,provider,quoteId,amount);
    }
}

